import {Elysia, status, t} from 'elysia'
import fs from "node:fs";

/*export let activeConnections = new Set()*/

export const logs = new Elysia({prefix: '/logs'})
    .resolve(({user}) => {
        if (user != "Bot") {
            return status(401)
        }
    })
    .get("/", () => {
        if (!fs.existsSync("./logs")) {
            console.info("Logs Folder doesn't exist!")
            return status(404)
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
    .delete("/", ({body}) => {
        let deletedFiles = []
        for (const file of body) {
            if (fs.existsSync(`./logs/${file}`)) {
                fs.rmSync(`./logs/${file}`)
                deletedFiles.push(file)
            }
        }
        if(deletedFiles.length == 0) return status(404)
        return status(202, deletedFiles)

    }, {body: t.Array(t.String())})
    .group("/:file", {params: t.Object({file: t.String()})}, app =>
        app
            .get("/", async ({params: {file}}) => {
                return fs.readFileSync(`./logs/${file}`, "utf-8")
            })
            .delete("/", async ({params: {file}}) => {
                console.log("file", file);
                if (fs.existsSync(`./logs/${file}`)) {
                    fs.rmSync(`./logs/${file}`)
                    return status(204)
                } else {
                    return status(404)
                }
            })
            /*.ws('/', {
                params: t.Object({file: t.String()}),
                open(ws) {
                    const {file} = ws.data.params
                    ws.send(fs.readFileSync(`./logs/${file}`, "utf-8"))
                    activeConnections.add(ws)
                },
                close(ws) {
                    ws.close()
                    activeConnections.clear(ws)
                }
            })*/
    )