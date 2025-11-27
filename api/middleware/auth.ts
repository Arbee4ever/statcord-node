import {client, config} from "../../index.ts";
import type {FastifyReply, FastifyRequest} from "fastify";

export async function auth(req: FastifyRequest, res: FastifyReply) {
    res.status(200)
    /*if (config.debug) {
        req.setDecorator("user", "Bot")
        return;
    }*/
    const authHeader = req.headers ? req.headers.authorization : "";

    if (authHeader && (authHeader.startsWith('Bearer ') || authHeader.startsWith('Bot '))) {
        if (authHeader.substring(4) == client.token) {
            req.setDecorator("user", "Bot")
            return;
        }

        const user = await fetch(`${process.env.DISCORD_API}/users/@me`, {
            headers: {
                Authorization: authHeader
            }
        })

        if (user.status >= 200 && user.status <= 299) {
            req.setDecorator("user", await user.json())
            res.status(200)
            return;
        } else {
            res.status(401);
            return;
        }
    } else {
        res.status(401);
        return;
    }
}