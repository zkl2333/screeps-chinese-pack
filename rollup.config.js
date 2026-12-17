import clear from 'rollup-plugin-clear'
import resolve from '@rollup/plugin-node-resolve'
import commonjs from '@rollup/plugin-commonjs'
import json from '@rollup/plugin-json'
import typescript from 'rollup-plugin-typescript2'
import { eslint } from 'rollup-plugin-eslint'
import banner from './banner'

export default {
    input: 'src/main.ts',
    output: {
        file: 'dist/main.js',
        format: 'iife',
        sourcemap: false,
        banner
    },
    plugins: [
        // 清除上次编译成果
        clear({ targets: ['dist'] }),
        resolve(),
        commonjs(),
        json(),
        eslint({}),
        // 编译 ts
        typescript({ tsconfig: './tsconfig.json' })
    ]
}
