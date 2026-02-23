import { spawn } from 'node:child_process'
import type {
    ChildProcessWithoutNullStreams,
    SpawnOptionsWithoutStdio
} from 'node:child_process'
import type { Writable } from 'node:stream'

export type DupshCommand = string|readonly string[]

export interface DupshOptions {
    spawn?:SpawnOptionsWithoutStdio
    stderr?:Writable
}

export interface DupshResult {
    left:ChildProcessWithoutNullStreams
    right:ChildProcessWithoutNullStreams
    completion:Promise<number>
}

function normalizeCommand (
    command:DupshCommand
):{ file:string, args:string[], useShell:boolean } {
    if (Array.isArray(command)) {
        if (command.length === 0) {
            throw new Error('command array must contain at least one entry')
        }

        return {
            file: command[0],
            args: command.slice(1),
            useShell: false
        }
    }

    if (typeof command !== 'string' || command.trim() === '') {
        throw new Error('command string must not be empty')
    }

    return {
        file: command,
        args: [],
        useShell: true
    }
}

function spawnCommand (
    command:DupshCommand,
    options:SpawnOptionsWithoutStdio = {}
):ChildProcessWithoutNullStreams {
    const normalized = normalizeCommand(command)

    const child = spawn(normalized.file, normalized.args, {
        ...options,
        shell: normalized.useShell,
        stdio: 'pipe'
    })

    return child
}

function waitForExit (
    child:ChildProcessWithoutNullStreams,
    label:'left'|'right'
):Promise<number> {
    return new Promise((resolve, reject) => {
        let settled = false

        child.once('error', err => {
            if (settled) return
            settled = true
            reject(new Error(`${label} command failed: ${err.message}`))
        })

        child.once('exit', (code, signal) => {
            if (settled) return
            settled = true

            if (typeof code === 'number') {
                resolve(code)
                return
            }

            if (signal) {
                resolve(1)
                return
            }

            resolve(0)
        })
    })
}

/**
 * Duplex shell commands.
 * @param leftCommand Command name
 * @param rightCommand Command name
 * @param {DupshOptions} [options] Spawn options and a writable for stderr
 * @returns {DupshResult}
 */
export function dupsh (
    leftCommand:DupshCommand,
    rightCommand:DupshCommand,
    options:DupshOptions = {}
):DupshResult {
    const left = spawnCommand(leftCommand, options.spawn)
    const right = spawnCommand(rightCommand, options.spawn)
    const stderr = options.stderr ?? process.stderr

    left.stdout.pipe(right.stdin)
    right.stdout.pipe(left.stdin)

    left.stderr.pipe(stderr, { end: false })
    right.stderr.pipe(stderr, { end: false })

    const leftExit = waitForExit(left, 'left')
    const rightExit = waitForExit(right, 'right')

    const completion = Promise.all([leftExit, rightExit])
        .then(([leftCode, rightCode]) => {
            return leftCode || rightCode
        })

    return {
        left,
        right,
        completion
    }
}

export async function exec (
    leftCommand:DupshCommand,
    rightCommand:DupshCommand,
    options:DupshOptions = {}
):Promise<number> {
    const result = dupsh(leftCommand, rightCommand, options)
    return result.completion
}
