import { SandpackPreview, SandpackProvider } from '@codesandbox/sandpack-react'
import type { SandpackFiles } from '@codesandbox/sandpack-react'
import { useMemo } from 'react'

interface StudioSandpackRuntimeProps {
  files: SandpackFiles
  bundleKey: string
}

export function StudioSandpackRuntime({ files, bundleKey }: StudioSandpackRuntimeProps) {
  const fileKeys = useMemo(() => Object.keys(files).sort().join(','), [files])

  return (
    <SandpackProvider
      key={`${bundleKey}-${fileKeys}`}
      template="react-ts"
      files={files}
      customSetup={{
        entry: '/src/main.tsx',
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
        style={{ height: '100%', width: '100%' }}
      />
    </SandpackProvider>
  )
}
