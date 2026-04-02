import { NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function GET() {
  try {
    const projectRoot = process.cwd()
    const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const zipFileName = `project-flow-manager-${timestamp}.zip`
    const zipFilePath = path.join('/tmp', zipFileName)

    console.log('Starting package generation...', { projectRoot, zipFileName })

    // 创建排除规则
    const excludePatterns = [
      'node_modules/*',
      '.next/*',
      '.git/*',
      'dist/*',
      'build/*',
      'coverage/*',
      '.vercel/*',
      '.turbo/*',
      '*.log',
      '.DS_Store',
      '.env.local',
      '.env.*.local',
      '*.zip',
      '*.tar.gz'
    ]

    const excludeArgs = excludePatterns.map(pattern => `-x '${pattern}'`).join(' ')

    // 使用zip命令创建压缩包
    const command = `cd "${projectRoot}" && zip -r "${zipFilePath}" . ${excludeArgs}`

    console.log('Executing zip command:', command)

    const { stdout, stderr } = await execAsync(command, {
      maxBuffer: 10 * 1024 * 1024 // 10MB buffer
    })

    console.log('Zip command output:', stdout)
    if (stderr) {
      console.log('Zip command stderr:', stderr)
    }

    // 检查文件是否创建成功
    const stats = await fs.stat(zipFilePath)
    console.log('Zip file created:', { size: stats.size, path: zipFilePath })

    if (stats.size === 0) {
      throw new Error('生成的zip文件为空')
    }

    // 读取生成的zip文件
    const zipBuffer = await fs.readFile(zipFilePath)
    console.log('Zip file read, size:', zipBuffer.length)

    // 删除临时文件
    try {
      await fs.unlink(zipFilePath)
      console.log('Temporary file deleted')
    } catch (e) {
      console.error('Failed to delete temporary file:', e)
    }

    // 返回zip文件
    return new NextResponse(zipBuffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${zipFileName}"`,
        'Content-Length': zipBuffer.length.toString(),
      },
    })
  } catch (error) {
    console.error('Download package error:', error)
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    })
    return NextResponse.json(
      { error: '生成下载包失败: ' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 }
    )
  }
}
