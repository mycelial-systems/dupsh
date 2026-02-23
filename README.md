# dupsh
[![tests](https://img.shields.io/github/actions/workflow/status/substrate-system/dupsh/nodejs.yml?style=flat-square)](https://github.com/substrate-system/dupsh/actions/workflows/nodejs.yml)
[![types](https://img.shields.io/npm/types/@substrate-system/icons?style=flat-square)](README.md)
[![module](https://img.shields.io/badge/module-ESM%2FCJS-blue?style=flat-square)](README.md)
[![semantic versioning](https://img.shields.io/badge/semver-2.0.0-blue?logo=semver&style=flat-square)](https://semver.org/)
[![Common Changelog](https://nichoth.github.io/badge/common-changelog.svg)](./CHANGELOG.md)
[![install size](https://flat.badgen.net/packagephobia/install/@substrate-system/dupsh)](https://packagephobia.com/result?p=@substrate-system/dupsh)
[![gzip size](https://flat.badgen.net/bundlephobia/minzip/@substrate-system/dupsh)](https://bundlephobia.com/package/@substrate-system/dupsh)
[![dependencies](https://img.shields.io/badge/dependencies-zero-brightgreen.svg?style=flat-square)](package.json)
[![license](https://img.shields.io/badge/license-Big_Time-blue?style=flat-square)](LICENSE)

pipe together two shell commands full duplex

Given two shell commands `a` and `b`, pipe the output of `a` to the input of `b`
and the output of `b` to the input of `a`:

```sh
a.stdout.pipe(b.stdin);
b.stdout.pipe(a.stdin);
```

This is a TypeScript version of the classic
[dupsh](https://www.npmjs.com/package/dupsh) module.

<details><summary><h2>Contents</h2></summary>

<!-- toc -->

- [Install](#install)
- [CLI](#cli)
  * [Use](#use)
- [Library API](#library-api)
- [Programmatic example](#programmatic-example)

<!-- tocstop -->

</details>

## Install

```sh
npm i -S @substrate-system/dupsh
```

## CLI

```sh
dupsh "CMD1" "CMD2"
```

### Use

```sh
usage: dupsh {OPTIONS} CMD1 CMD2

  Spawn CMD1 and CMD2, piping the stdout of CMD1 to the stdin of CMD2,
  and the stdout of CMD2 to the stdin of CMD1.

  stderr from both processes is forwarded to the dupsh stderr.

OPTIONS are:

  -h --help  Show this message.
```

## Library API

```ts
import { dupsh, exec } from 'dupsh'
```

```ts
type DupshCommand = string|readonly string[]

interface DupshOptions {
  spawn?:SpawnOptionsWithoutStdio
  stderr?:Writable
}

interface DupshResult {
  left:ChildProcessWithoutNullStreams
  right:ChildProcessWithoutNullStreams
  completion:Promise<number>
}
```

* `dupsh(leftCommand, rightCommand, options)` starts both commands and returns
  process handles plus a `completion` promise.
* `exec(leftCommand, rightCommand, options)` is a convenience wrapper that
  resolves to the final exit code.
* String commands run via shell (`shell: true`) to preserve CLI-style command
  usage.
* Array commands run directly without a shell (`[file, ...args]`).


## Programmatic example

```ts
import { exec } from 'dupsh'

const code = await exec(
  [process.execPath, '-e', "process.stdout.write('A\\n')"],
  [process.execPath, '-e', "process.stdout.write('B\\n')"]
)

process.exitCode = code
```
