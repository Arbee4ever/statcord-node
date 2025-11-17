import {Elysia, status, t} from 'elysia'
import swagger from "@elysiajs/swagger";
import cors from "@elysiajs/cors";
import {guilds} from './guilds.ts'
import node from "@elysiajs/node";
import {client, config} from "../index.ts";
import {logs} from "./logs.ts";

const standard = new Elysia({adapter: node()})
    .use(cors())
    .use(swagger({documentation: {info: {title: "Statcord API Documentation", version: "1.0.0"}}, exclude: /\/v.*/}))
    .resolve({as: "global"}, async ({headers}): Promise<any> => {
        if (config.debug) return {user: "Bot"}
        const authHeader = headers.authorization;

        if (authHeader && (authHeader.startsWith('Bearer ') || authHeader.startsWith('Bot '))) {
            if (authHeader.substring(4) == client.token) return {user: "Bot"}

            const user = await fetch(`${process.env.DISCORD_API}/users/@me`, {
                headers: {
                    Authorization: authHeader
                }
            })

            if (user.status >= 200 && user.status <= 299) {
                return {user: await user.json()};
            } else {
                return status(401);
            }
        } else {
            return status(401);
        }
    })
    .onError(({code, error}) => {
        if (code === 'VALIDATION')
            return JSON.parse(error.message).summary
    })
    .get("/", () => `Hello World!`)
    .use(guilds)
    .use(logs)

const v1 = new Elysia({adapter: node(), prefix: "/v1"})
    .use(standard)

const app = new Elysia({adapter: node()})
    .use(standard)
    .use(v1)
    .resolve(({user}) => {
        if (user != "Bot") {
            return status(401)
        }
    })
    .listen(8080, ({url}) => {
        console.log(`🦊 Elysia is running at ${url}`)
    })

export default app;