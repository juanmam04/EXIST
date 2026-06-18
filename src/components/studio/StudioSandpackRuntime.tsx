import { SandpackPreview, SandpackProvider, useSandpack } from '@codesandbox/sandpack-react'
import type { SandpackFiles } from '@codesandbox/sandpack-react'

interface StudioSandpackRuntimeProps {
  files: SandpackFiles
  bundleKey: string
}

function SandpackCompileError() {
  const { sandpack } = useSandpack()
  if (!sandpack.error) return null

  const message = sandpack.error.message?.trim() || 'No se pudo compilar la preview.'

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 max-h-36 overflow-auto border-t border-red-500/30 bg-red-950/95 px-3 py-2 text-[11px] leading-relaxed text-red-100">
      {message}
    </div>
  )
}

export function StudioSandpackRuntime({ files, bundleKey }: StudioSandpackRuntimeProps) {
  const fileKeys = Object.keys(files).sort().join(',')

  return (
    <div className="exist-sandpack-host relative h-full w-full min-h-0">
      <SandpackProvider
        key={`${bundleKey}-${fileKeys}`}
        template="react-ts"
        files={files}
        className="h-full w-full"
        style={{ height: '100%', width: '100%' }}
        customSetup={{
          dependencies: {
            'react-router-dom': '^6.28.0',
          },
        }}
        options={{
          autorun: true,
          autoReload: true,
          recompileMode: 'immediate',
          recompileDelay: 300,
        }}
      >
        <SandpackPreview
          showNavigator={false}
          showRefreshButton={false}
          showOpenInCodeSandbox={false}
          style={{ height: '100%', width: '100%', flex: 1 }}
        />
        <SandpackCompileError />
      </SandpackProvider>
    </div>
  )
}
