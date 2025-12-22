import { assert, ClientError, DataField, DataType, Model, registerController, registerModel } from "../dyapi/dyapi.js";
import { ptpContainer } from "./DataBase.js";
import COS from 'cos-nodejs-sdk-v5';
import { config } from "dotenv";
import fs from 'fs';
config();

let rateLock = false;

const askForLock = async () => {
    while (rateLock) {
        await new Promise(resolve => setTimeout(resolve, 1));
    }
    rateLock++;
}

const cos = new COS({
    SecretId: process.env.COS_SECRET_ID,
    SecretKey: process.env.COS_SECRET_KEY
});

// COS Promise wrapper
const cosPromise = (method, params) => {
    return new Promise((resolve, reject) => {
        method.call(cos, params, (err, data) => {
            if (err) reject(err);
            else resolve(data);
        });
    });
};

export default async () => {

    const JudgesModel = new Model(ptpContainer, "judges");
    await JudgesModel.setField(
        new DataField("name", DataType.String),
        new DataField("code", DataType.String),
        new DataField("type", DataType.String),
        new DataField("platform", DataType.String),
        new DataField("level", DataType.String),
        new DataField("online", DataType.Number)
    );
    // 字段：name, type（changshe, liudong）, platform, level(xuezhe, yanjiuyuan, gongchengshi), online

    const CandidatesModel = new Model(ptpContainer, "candidates");
    await CandidatesModel.setField(
        new DataField("name", DataType.String),
        new DataField("platform", DataType.String),
        new DataField("level", DataType.String),
        new DataField("archiveURL", DataType.String),
        new DataField("score1", DataType.Number),
        new DataField("score2", DataType.Number),
        new DataField("score3", DataType.Number),
        new DataField("num1", DataType.Number),
        new DataField("num2", DataType.Number),
        new DataField("num3", DataType.Number),
        new DataField("totalScore", DataType.Float)
    )
    // 字段：name，platform, level(xuezhe, yanjiuyuan, gongchengshi,pinyong), score1, score2, score3, num1, num2, num3, totalScore

    const RateEntryModel = new Model(ptpContainer, "rateentry");
    await RateEntryModel.setField(
        new DataField("judgeId", DataType.Number),
        new DataField("candidateId", DataType.Number),
        new DataField("score", DataType.Number),
        new DataField("details", DataType.String)
    )
    // 字段：judgeId, candidateId, score, details

    const RatePlatformModel = new Model(ptpContainer, "rateplatform");
    await RatePlatformModel.setField(
        new DataField("judgeId", DataType.Number),
        new DataField("platform", DataType.String),
        new DataField("comment", DataType.String)
    )
    // 字段：judgeId, platform, comment
    registerModel("judge", JudgesModel);
    registerModel("candidate", CandidatesModel);
    registerModel("rateentry", RateEntryModel);
    registerModel("rateplatform", RatePlatformModel);

    registerController("judgeOnline", async (ctx) => {
        const { judgeId, online } = ctx.request.body;
        await JudgesModel.update({
            id: judgeId
        }, {
            online: !!online
        })
        ctx.response.body = { code: 200, msg: "更新成功" }
    })
    registerController("clearRate", async (ctx) => {
        await RateEntryModel.remove({})
        await RatePlatformModel.remove({})
        await JudgesModel.update({}, {
            online: 0
        })
        await CandidatesModel.update({}, {
            score1: 0,
            num1: 0,
            score2: 0,
            num2: 0,
            score3: 0,
            num3: 0,
            totalScore: 0
        })
        rateLock = false;
        ctx.response.body = { code: 200, msg: "清空成功" }
    })

    registerController("submitPersonRate", async (ctx) => {
        const { judgeId, candidateId, score, details } = ctx.request.body;
        
        // 检查是否已经打分过
        const existingEntry = (await RateEntryModel.read({
            filter: {
                judgeId,
                candidateId
            }
        }))[0]
        
        const judge = (await JudgesModel.read({
            id: judgeId
        }))[0]
        assert(judge, ClientError, 400, "judgeId 不存在")
        
        // 要个锁
        await askForLock();
        
        const candidate = (await CandidatesModel.read({
            id: candidateId
        }))[0]
        assert(candidate, ClientError, 400, " candidateId 不存在")

        let obj = {};
        const isUpdate = !!existingEntry
        const oldScore = isUpdate ? existingEntry.score : 0
        const scoreDiff = score - oldScore // 分数差值
        
        // 确定评分类型并计算分数变化
        // 如果是常设评委且有平台，则计入分数2。此时需要保证平台一致
        if (judge.type == "changshe" && judge.platform != null && judge.platform.split("|").includes(candidate.platform)) {
            obj = {
                score2: candidate.score2 + scoreDiff,
            }
            if(!isUpdate){
                obj.num2 = candidate.num2 + 1;
            }
        }// 如果是常设评委且没有平台或平台不一致，则计入分数1
        else if (judge.type == "changshe") {
            obj = {
                score1: candidate.score1 + scoreDiff,
            }
            if(!isUpdate){
                obj.num1 = candidate.num1 + 1;
            }
        }// 如果是流动评委，则计入分数3
        else if (judge.type == "liudong") {
            let hasPermission = false;
            if (judge.platform != null && judge.platform.split("|").includes(candidate.platform)) {
                if (judge.level == "xuezhe") { hasPermission = true; }
                else if (judge.level == "yanjiuyuan") {
                    hasPermission = candidate.level == "pinyong";
                } else if (judge.level == "gongchengshi") {
                    hasPermission = candidate.level == "pinyong";
                }
            }
            if (hasPermission) {
                obj = {
                    score3: candidate.score3 + scoreDiff,
                }
                if(!isUpdate){
                    obj.num3 = candidate.num3 + 1;
                }
            } else {
                rateLock--;
                throw new ClientError(400, "无权限");
            }
        }
        
        // 最后将分数按20% 40% 40%加权得到总分
        let updatedObj = Object.assign(candidate, obj)
        obj.totalScore = 0;

        if (updatedObj.num1 > 0) {
            obj.totalScore += (updatedObj.score1 / updatedObj.num1) * 0.2;
        }
        if (updatedObj.num2 > 0) {
            obj.totalScore += (updatedObj.score2 / updatedObj.num2) * 0.4;
        }
        if (updatedObj.num3 > 0) {
            obj.totalScore += (updatedObj.score3 / updatedObj.num3) * 0.4;
        }
        
        await CandidatesModel.update({
            id: candidateId
        }, obj)
        
        // 释放锁
        rateLock--;
        
        // 插入或更新记录
        if (isUpdate) {
            await RateEntryModel.update({
                id: existingEntry.id
            }, {
                score,
                details
            })
        } else {
            await RateEntryModel.create({
                judgeId,
                candidateId,
                score,
                details
            })
        }

        ctx.response.body = { code: 200, msg: isUpdate ? "修改成功" : "打分成功" }
    })

    registerController("submitPlatformRate", async (ctx) => {
        // 提交平台评价。只写评语不算分。支持修改已有评价。
        const { judgeId, platform, comment } = ctx.request.body;
        
        // 检查是否已存在评价
        const existingEntry = (await RatePlatformModel.read({
            filter: {
                judgeId,
                platform
            }
        }))[0];
        
        if (existingEntry) {
            // 修改已有评价
            await RatePlatformModel.update(
                { id: existingEntry.id },
                { comment }
            );
            ctx.response.body = { code: 200, msg: "修改成功" };
        } else {
            // 新建评价
            await RatePlatformModel.create({
                judgeId,
                platform,
                comment
            });
            ctx.response.body = { code: 200, msg: "评价成功" };
        }
    })

    registerController("updateCandidateArchive", async (ctx) => {
        const { candidateId } = ctx.request.body;
        const file = ctx.request.files.file;

        let key = `archives/${candidateId}/archive.pdf`;
        let filePath = file.filepath || file.path;
        let fileBuffer = fs.readFileSync(filePath);
        if (!(typeof candidateId == "string" && candidateId.startsWith("platform_"))) {
            const candidate = (await CandidatesModel.read({ id: candidateId }))[0];
            assert(candidate, ClientError, 400, "candidateId 不存在");
        }
        await cosPromise(cos.putObject, {
            Bucket: process.env.COS_BUCKET,
            Region: process.env.COS_REGION,
            Key: key,
            Body: fileBuffer
        });
        // 删除临时文件
        fs.unlinkSync(filePath);
        await CandidatesModel.update({ id: candidateId }, { archiveURL: key });
        ctx.response.body = { code: 200, msg: "自评表上传成功", key };
    })


}