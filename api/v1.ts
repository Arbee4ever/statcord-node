import Fastify, {type FastifyHttpOptions, type FastifyInstance} from "fastify";
import fastifyCors from "@fastify/cors";
import fastifySwagger from "@fastify/swagger";
import fastifyWebsocket from "@fastify/websocket";
import {auth} from "./middleware/auth.ts";
import fastifyApiReference from "@scalar/fastify-api-reference";
import {guilds} from "./guilds.ts";
import {logs} from "./logs.ts";
import {log_file} from "../index.ts";

async function standard(fastify: FastifyInstance, options: FastifyHttpOptions<any>) {
    fastify
        .decorateRequest("user", null)
        .addHook("preHandler", auth)
        .get("/", (req) => `Hello World!`)
        .register(guilds, {prefix: "/guilds"})
        .register(logs, {prefix: "/logs"})
}

async function v1(fastify: FastifyInstance, options: FastifyHttpOptions<any>) {
    fastify.register(standard)
}

export let fastify: FastifyInstance;

export async function start() {
    fastify = Fastify({
        logger: {
            transport: {
                targets: [
                    {
                        target: 'pino-pretty',
                        options: {
                            destination: log_file.path.toString()
                        }
                    },
                    {
                        target: 'pino-pretty'
                    }
                ],
            },
            file: log_file.path.toString(),
            serializers: {
                req(request) {
                    return {
                        method: request.method,
                        url: request.url,
                        headers: request.headers,
                        host: request.host,
                        remoteAddress: request.ip,
                        remotePort: request.socket.remotePort
                    }
                }
            }
        }
    })
        .register(fastifyWebsocket)
        .register(fastifyCors)
        .register(v1, {prefix: "/v1"})
        .register(fastifySwagger, {openapi: {info: {title: "Statcord API Documentation", version: "1.0.0"}}})
        .register(fastifyApiReference, {routePrefix: "/docs"})
        .register(standard)

    await fastify.ready()
    fastify.listen({port: 8080}, (err, address) => {
        if (err) {
            fastify.log.error(err)
            process.exit(1)
        }
        fastify.log.info(`API is running at ${address}`)
    })
}

export async function stop() {
    await fastify.close()
}