import { DataField, DataType, Model, registerModel, VALIDATORS } from "../dyapi/dyapi.js";
import { ptpContainer } from "./DataBase.js";
/*
export const runAfter=["DataBase.js"];
export const operationLogModel = new Model(ptpContainer, "operationlog");

export default async ()=> {
    await operationLogModel.setPermission("DEFAULT","R").
    setField(
        new DataField("code", DataType.String, "FFFFF").setValidator(VALIDATORS.length(5,5)),
        new DataField("user", DataType.Number, 0),
        new DataField("item", DataType.String, ""),
        new DataField("delta", DataType.String, ""),
        new DataField("time", DataType.Date, null),
    );
    registerModel("operationlog", operationLogModel);
}

export const writeOperationLog = async (code, user, item, delta) => {
    return await operationLogModel.create({
        code,
        user,
        item: ((typeof item== 'string')? item : JSON.stringify(item))??"null",
        delta: ((typeof delta== 'string')? delta : JSON.stringify(delta))??"null",
    });
}

*/

export const writeOperationLog = async (code, user, item, delta) => {
    return true;
}