import { spawn } from 'node:child_process'
import { PassThrough } from 'node:stream'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { test } from '@substrate-system/tapzero'
import { runDupsh } from '../src/index.js'

test('runDupsh pipes stdout of each process into the other stdin', async t => {
    const leftProgram = [
        process.execPath,
        '-e',
        [
            "process.stdout.write('from-left\\n')",
            'process.stdout.end()',
            "process.stdin.setEncoding('utf8')",
            "let body=''",
            "process.stdin.on('data', chunk => { body += chunk })",
            "process.stdin.on('end', () => process.stderr.write('left:' + body.trim() + '\\n'))"
        ].join(';')
    ]

    const rightProgram = [
        process.execPath,
        '-e',
        [
            "process.stdout.write('from-right\\n')",
            'process.stdout.end()',
            "process.stdin.setEncoding('utf8')",
            "let body=''",
            "process.stdin.on('data', chunk => { body += chunk })",
            "process.stdin.on('end', () => process.stderr.write('right:' + body.trim() + '\\n'))"
        ].join(';')
    ]

    const stderr = new PassThrough()
    stderr.setEncoding('utf8')
    let collectedStderr = ''
    stderr.on('data', chunk => {
        collectedStderr += chunk
    })

    const code = await runDupsh(leftProgram, rightProgram, { stderr })
    stderr.end()
    await once(stderr, 'finish')

    t.equal(code, 0, 'returns 0 when both commands exit successfully')
    t.ok(
        collectedStderr.includes('left:from-right'),
        'left process received right stdout via stdin'
    )
    t.ok(
        collectedStderr.includes('right:from-left'),
        'right process received left stdout via stdin'
    )
})

test('runDupsh returns the first non-zero exit code', async t => {
    const leftProgram = [process.execPath, '-e', 'process.exit(7)']
    const rightProgram = [
        process.execPath,
        '-e',
        [
            'process.stdin.resume()',
            "process.stdin.on('end', () => process.exit(0))"
        ].join(';')
    ]

    const code = await runDupsh(leftProgram, rightProgram)
    t.equal(code, 7, 'non-zero exit code is returned')
})

test('cli prints usage and exits with code 1 when missing commands', async t => {
    const cliPath = resolve(process.cwd(), 'dist/bin.js')
    const child = spawn(process.execPath, [cliPath], {
        stdio: ['ignore', 'pipe', 'pipe']
    })

    const result = await captureOutput(child)
    t.equal(result.code, 1, 'missing args exits with status 1')
    t.ok(result.stdout.includes('usage: dupsh'), 'prints usage text')
})

test('cli --help prints usage and exits with code 0', async t => {
    const cliPath = resolve(process.cwd(), 'dist/bin.js')
    const child = spawn(process.execPath, [cliPath, '--help'], {
        stdio: ['ignore', 'pipe', 'pipe']
    })

    const result = await captureOutput(child)
    t.equal(result.code, 0, '--help exits with status 0')
    t.ok(result.stdout.includes('usage: dupsh'), 'prints usage text')
})

function captureOutput (
    child:ReturnType<typeof spawn>
):Promise<{ code:number, stdout:string, stderr:string }> {
    return new Promise((resolve, reject) => {
        let stdout = ''
        let stderr = ''

        child.stdout?.setEncoding('utf8')
        child.stderr?.setEncoding('utf8')

        child.stdout?.on('data', chunk => {
            stdout += chunk
        })
        child.stderr?.on('data', chunk => {
            stderr += chunk
        })

        child.once('error', reject)
        child.once('exit', (code, signal) => {
            if (signal) {
                resolve({ code: 1, stdout, stderr })
                return
            }

            resolve({ code: code ?? 0, stdout, stderr })
        })
    })
}
