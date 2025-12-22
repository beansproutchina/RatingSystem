import Settings from './config/settings.js';
import * as dyapi from './dyapi/dyapi.js';
import Koa from 'koa';
import Router from '@koa/router'
import fs from 'fs'
import settings from './config/settings.js';
import koaBody from 'koa-body-esm';
import path from 'path';  // 引入 path 模块处理路径
import { writeOperationLog } from './config/OperationLog.js';
import { config } from 'dotenv';

config();
const koa = new Koa();
const router = new Router();

koa.proxy = true;

dyapi.logger.level = settings.logLevel;
const start = async () => {
  try {
    let files = fs.readdirSync('./config');
    let modules = [];
    let modulesSorted = [];
    for (let file of files) {
      let module = null;
      try {
        module = await import(`./config/${file}`);
      }catch(e) {
        dyapi.logger.error(`Error occured while importing module ${file}: ${e}`);
      }
      if (module!=null && typeof module.default === 'function') {
        modules.push({ file,runAfter:[], ...module });
      }
    }
    while (modules.length > 0){
      let m=modules.findIndex(v=>v.runAfter.length==0);
      if (m>=0){
        modulesSorted.push(modules[m]);
        modules.forEach(v=>{
          if(v.runAfter.includes(modules[m].file)){
            v.runAfter.splice(v.runAfter.indexOf(modules[m].file),1);
          }
        })
        modules.splice(m,1);
      }else{
        throw new Error(`Circular dependency detected: ${modules.map(v=>v.file).join(' -> ')}`);
        break;
      }
    }
    
    for (let module of modulesSorted) {
      await module.default();
    }

    for (let controller in dyapi.Configs.controllers) {
    dyapi.logger.info(`registered controller ${controller}`);
    router.all(`/${settings.urlPrefix}/${controller}`, dyapi.Configs.controllers[controller]);
  }
  for (let model in dyapi.Configs.models) {
    dyapi.logger.info(`registered model ${model}`);
    router.get(`/${settings.urlPrefix}/${model}s`, async (ctx) => {
      let res = await dyapi.Configs.models[model].Q("RL", ctx.state, ctx.query, {});
      ctx.etag = dyapi.Configs.currentEtag;
      ctx.response.body = res;
    })
    router.get(`/${settings.urlPrefix}/${model}s/:id`, async (ctx) => {
      let query = ctx.query;
      query.id = ctx.params.id;
      let res = await dyapi.Configs.models[model].Q("RO", ctx.state, query, {});
      ctx.etag = dyapi.Configs.currentEtag;
      ctx.response.body = res;
    })
    router.post(`/${settings.urlPrefix}/${model}s`, async (ctx) => {
      let res = await dyapi.Configs.models[model].Q("C", ctx.state, ctx.query, ctx.request.body);
      ctx.response.body = res;
      if(dyapi.Configs.models[model].logcode){ writeOperationLog(dyapi.Configs.models[model].logcode+"10",ctx.state.user?.id ?? -1,res,ctx.request.body)}
    })
    router.put(`/${settings.urlPrefix}/${model}s/:id`, async (ctx) => {
      let query = ctx.query;
      query.id = ctx.params.id;
      let res = await dyapi.Configs.models[model].Q("U", ctx.state, query, ctx.request.body);
      ctx.response.body = res;
      if(dyapi.Configs.models[model].logcode){ writeOperationLog(dyapi.Configs.models[model].logcode+"30",ctx.state.user?.id ?? -1,ctx.params.id,ctx.request.body)}
    })
    router.put(`/${settings.urlPrefix}/${model}s`, async (ctx) => {
      let res = await dyapi.Configs.models[model].Q("U", ctx.state, ctx.query, ctx.request.body);
      ctx.response.body = res;
      if(dyapi.Configs.models[model].logcode){ writeOperationLog(dyapi.Configs.models[model].logcode+"31",ctx.state.user?.id ?? -1,ctx.query,ctx.request.body)}
    })
    router.delete(`/${settings.urlPrefix}/${model}s/:id`, async (ctx) => {
      let query = ctx.query;
      query.id = ctx.params.id;
      let res = await dyapi.Configs.models[model].Q("D", ctx.state, query, {});
      ctx.response.body = res;
      
      if(dyapi.Configs.models[model].logcode){ writeOperationLog(dyapi.Configs.models[model].logcode+"40",ctx.state.user?.id ?? -1,ctx.params.id,ctx.request.body)}
    })
    router.delete(`/${settings.urlPrefix}/${model}s`, async (ctx) => {
      let res = await dyapi.Configs.models[model].Q("D", ctx.state, ctx.query, ctx.request.body);
      ctx.response.body = res;
      if(dyapi.Configs.models[model].logcode){ writeOperationLog(dyapi.Configs.models[model].logcode+"41",ctx.state.user?.id ?? -1,ctx.query,ctx.request.body)}
    })
    for (let service of dyapi.Configs.models[model].services) {
      router[service.method](`/${settings.urlPrefix}/${model}s/${service.path}`, async (ctx) => {
        let res = await dyapi.Configs.models[model].Q(service.path, ctx.state, ctx.query, ctx.request.body);
        ctx.response.body = res;
      })
    }
  }
  koa.use(koaBody({
    multipart: true,
    formidable: {
      maxFileSize: 200 * 1024 * 1024,    // 设置上传文件大小最大限制，默认2M
      uploadDir : path.join(import.meta.dirname, "upload"),
      keepExtensions: true
    }
  }));
  for (let middleware in dyapi.Configs.middlewares) {
    dyapi.logger.info(`registered middleware ${middleware}`);
    koa.use(dyapi.Configs.middlewares[middleware]);
  }

  koa.use(async (ctx, next) => {
    //logger
    let t = new Date();
    if (ctx.query.filter !== undefined) {
      try { ctx.query.filter = JSON.parse(ctx.query.filter); } catch (e) { ctx.query.filter = null };
    }
    if(ctx.request.files != null && Object.keys(ctx.request.files).length > 0){
      ctx.request.body.files = ctx.request.files;
    }
    ctx.state.appendixData = null;
    ctx.state.settingsOverrides = {};
    await next();
    if(ctx.response.body!=null){
      if(ctx.state.appendixData!= null){
        ctx.response.body =Object.assign(ctx.response.body, ctx.state.appendixData);
      }
    }
    dyapi.logger.info(`${ctx.method} [${ctx.state?.usertype} ${ctx.state?.user?.username ?? ""}] ${ctx.url} ${ctx.status} ${new Date() - t}ms`);
  })

  koa.use(async (ctx, next) => {
    //not found
    try {
      await next();
      if (ctx.body == null) {
        ctx.body = {
          code: 400,
          message: "方法/资源不存在"
        };
      }
    } catch (err) {
      ctx.status = 200
      ctx.body = {
        code: err.statusCode || err.status || 500,
        message: err.message
      };
      if(!(err.statusCode && err.statusCode>= 200 && err.statusCode<= 299)){
        dyapi.logger.error(err)
      }
    }
  })
  koa.use(router.routes()).use(router.allowedMethods())

  dyapi.__ready();
  koa.listen(Settings.port);
  dyapi.logger.info(`server started on http://localhost:${Settings.port}`)
} catch (err) {
  dyapi.logger.error(err)
  process.exit(1)
}
}

start();
