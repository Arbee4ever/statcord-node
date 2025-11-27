import fs from "node:fs";
import type {FastifyHttpOptions, FastifyInstance, FastifyRequest} from "fastify";

export function logs(fastify: FastifyInstance, options: FastifyHttpOptions<any>) {
    fastify
        .addHook("preHandler", (req, reply, done) => {
            let user: string | {id: string} = req.getDecorator("user")
            if (user != "Bot") {
                reply.status(401).send("401 Unauthorized")
            }
            done()
        })
        .get("/", (request, reply) => {
            if (!fs.existsSync("./logs")) {
                reply.status(404)
                return;
            }
            let folder = fs.readdirSync("./logs")
            return folder.map(file => {
                let size = fs.statSync(`./logs/${file}`).size / (1024 * 1024)
                return {
                    name: file,
                    size: size.toFixed(2) + "MB"
                }
            })
        })
        .delete("/", (request: FastifyRequest<{Body: string[]}>, reply) => {
            let deletedFiles: string[] = []
            for (const file of request.body) {
                if (fs.existsSync(`./logs/${file}`)) {
                    fs.rmSync(`./logs/${file}`)
                    deletedFiles.push(file)
                }
            }
            if (deletedFiles.length == 0) return reply.status(404)
            return reply.status(202).send(deletedFiles)

        })
        .register((fastify, _) => {
            fastify
                .get("/", (request: FastifyRequest<{Params: {file: string}}>, reply) => {
                    const {file} = request.params;
                    return fs.readFileSync(`./logs/${file}`, "utf-8")
                })
                .delete("/", (request: FastifyRequest<{Params: {file: string}}>, reply) => {
                    const {file} = request.params;
                    console.log("file", file);
                    if (fs.existsSync(`./logs/${file}`)) {
                        fs.rmSync(`./logs/${file}`)
                        return reply.status(204)
                    } else {
                        return reply.status(404)
                    }
                })
                .get('/ws', {websocket: true}, (socket, request: FastifyRequest<{Params: {file: string}}>) => {
                    const {file} = request.params;
                    socket.send(fs.readFileSync(`./logs/${file}`, "utf-8"))
                })
        }, {prefix: "/:file"})
}