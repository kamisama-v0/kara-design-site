import "reflect-metadata";
import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { type NestExpressApplication } from "@nestjs/platform-express";
import { resolve } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { existsSync } from "node:fs";

@Controller("healthz")
class HealthController {
  @Get()
  health() { return {status:"ok",service:"kara-showcase"}; }
}
@Module({controllers: [HealthController]})
class AppModule {}

async function main() {
 const app = await NestFactory.create<NestExpressApplication>(AppModule);
 app.disable("x-powered-by");
 app.enableShutdownHooks();
 const root = process.cwd();
 if (process.argv.includes("--dev")) {
   const {createServer} = await import("vite");
   const vite = await createServer({root,server:{middlewareMode:true,hmr:{server:app.getHttpServer()}}});
   app.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
     if (req.url?.split("?")[0] === "/healthz") return next();
     vite.middlewares(req, res, next);
   });
 } else {
   if (!existsSync(resolve(root,"dist/index.html"))) throw new Error("Jalankan bun run build terlebih dahulu.");
   app.useStaticAssets(resolve(root,"dist"));
 }
 const host = process.env.HOST || "127.0.0.1";
 const port = Number(process.env.PORT || 5180);
 await app.listen(port,host);
 console.log("Kara Design: http://"+host+":"+port);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
