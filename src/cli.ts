import { parseArgs } from 'node:util'
import { runDupsh } from './index.js'
import { USAGE } from './usage.js'

export async function main (argv:string[]):Promise<number> {
    const parsed = parseArgs({
        args: argv,
        allowPositionals: true,
        options: {
            help: {
                short: 'h',
                type: 'boolean'
            }
        },
        strict: false
    })

    if (parsed.values.help) {
        printUsage(process.stdout)
        return 0
    }

    if (parsed.positionals.length < 2) {
        printUsage(process.stdout)
        return 1
    }

    return runDupsh(parsed.positionals[0], parsed.positionals[1], {
        stderr: process.stderr
    })
}

export function printUsage (out:NodeJS.WriteStream):void {
    out.write(USAGE)
}
