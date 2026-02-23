#!/usr/bin/env node
import { main } from './cli.js'

main(process.argv.slice(2))
    .then(exitCode => {
        process.exitCode = exitCode
    })
    .catch(err => {
        const msg = err instanceof Error ? err.message : String(err)
        process.stderr.write(`${msg}\n`)
        process.exitCode = 1
    })
