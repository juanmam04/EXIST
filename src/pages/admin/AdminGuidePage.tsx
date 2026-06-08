import { Link } from 'react-router-dom'
import { AdminGuideStep } from '../../components/admin/AdminGuideSection'
import { Button } from '../../components/ui/Button'

export function AdminGuidePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div>
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">
          Platform playbook
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-white">How EXIST works</h2>
        <p className="mt-2 text-sm leading-relaxed text-exist-muted">
          EXIST no es un chatbot genérico ni una red social de posts aleatorios. Es una plataforma
          para pensar ideas, convertirlas en Builds, publicar progreso real y lanzar software.
        </p>
      </div>

      <section className="space-y-4">
        <h3 className="text-sm font-medium text-white">El funnel del producto</h3>
        <div className="rounded-xl border border-exist-border bg-exist-bg p-4 font-mono text-xs text-zinc-400">
          Think Space → My Ideas → New Build → Workspace → Publish → Explore → Launch
        </div>
        <p className="text-sm text-exist-muted">
          Pensar es gratis. Guardar ideas es gratis. Construir software real y usar la red de
          ejecución requiere Builder cuando el usuario está listo.
        </p>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-medium text-white">Think Space & My Ideas</h3>
        <AdminGuideStep step={1} title="Pensar sin presión" links={[{ label: 'Open Think', to: '/think' }]}>
          <p>
            En <strong className="text-zinc-300">/think</strong>, el usuario explora ideas con
            EXIST. Las conversaciones pueden guardarse como Ideas en{' '}
            <strong className="text-zinc-300">My Ideas</strong> sin crear un Build.
          </p>
          <p>No hay upload de archivos — solo conversación + refinamiento estructurado.</p>
        </AdminGuideStep>
        <AdminGuideStep
          step={2}
          title="Guardar y refinar ideas"
          links={[{ label: 'My Ideas', to: '/ideas' }]}
        >
          <p>
            Desde Think o el detalle de una idea, el usuario puede generar resumen, encontrar
            supuestos débiles, definir MVP y marcar la idea como{' '}
            <em>ready to build</em> antes de pagar.
          </p>
        </AdminGuideStep>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-medium text-white">Cómo se “sube” un Build</h3>
        <p className="text-sm text-exist-muted">
          <strong className="text-zinc-300">No hay upload de código ni ZIP.</strong> Un Build se
          crea desde una idea y EXIST genera un execution system. Publicar = hacer visible el
          progreso en la red.
        </p>

        <AdminGuideStep
          step={3}
          title="Crear el Build"
          links={[
            { label: 'New Build', to: '/app/builds/new' },
            { label: 'Admin Builds', to: '/admin/builds' },
          ]}
        >
          <ol className="list-decimal space-y-1 pl-4">
            <li>Usuario escribe idea en New Build, Think, o convierte una Idea guardada.</li>
            <li>EXIST llama <code className="text-zinc-400">/api/generate</code> y crea workspace.</li>
            <li>El Build vive en My Builds con sesiones, scope, feedback y launch plan.</li>
          </ol>
        </AdminGuideStep>

        <AdminGuideStep step={4} title="Publicar en la red (no es subir archivos)">
          <ol className="list-decimal space-y-1 pl-4">
            <li>Abrir workspace → tab <strong className="text-zinc-300">Settings</strong>.</li>
            <li>Activar <strong className="text-zinc-300">Publish this Build publicly</strong>.</li>
            <li>Configurar slug, categoría, demo URL y badge “Looking for feedback”.</li>
            <li>El Build aparece en <strong className="text-zinc-300">/explore</strong> y en{' '}
              <strong className="text-zinc-300">/p/[slug]</strong>.
            </li>
          </ol>
          <p className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-200/90">
            Hoy Explore lee builds públicos del localStorage del navegador + mocks de demo. En
            producción multi-usuario esto debe venir de Supabase.
          </p>
        </AdminGuideStep>

        <AdminGuideStep
          step={5}
          title="Destacar en Explore (admin)"
          links={[{ label: 'Network admin', to: '/admin/network' }]}
        >
          <p>
            En Admin → Builds o Network, marca un build como <strong className="text-zinc-300">Featured</strong>.
            Los featured aparecen primero en Explore para este browser.
          </p>
        </AdminGuideStep>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-medium text-white">Cómo funciona la red social</h3>
        <p className="text-sm text-exist-muted">
          La red EXIST gira solo alrededor de Builds reales — no posts aleatorios. Superficies
          públicas:
        </p>

        <AdminGuideStep
          step={6}
          title="Explore — descubrir Builds"
          links={[{ label: 'Open Explore', to: '/explore' }]}
        >
          <p>Feed de Builds públicos: Trending, New, Shipping, Launched, Feedback wanted, Repo connected.</p>
          <p>Los usuarios filtran por categoría y buscan por nombre o problema.</p>
        </AdminGuideStep>

        <AdminGuideStep step={7} title="Public Build Page — /p/:slug">
          <p>Cada build publicado tiene página propia con:</p>
          <ul className="list-disc space-y-1 pl-4">
            <li>Stage, problema, tagline, scores de ejecución</li>
            <li>Roadmap público y changelog (updates)</li>
            <li>Links a demo y GitHub</li>
            <li>Follow, waitlist, feedback (UI lista; persistencia cross-user pendiente)</li>
          </ul>
        </AdminGuideStep>

        <AdminGuideStep
          step={8}
          title="Launch — salir a producción"
          links={[{ label: 'Launches admin', to: '/admin/launches' }]}
        >
          <p>
            En el workspace → tab Launch: checklist, copy para X/Product Hunt, email waitlist.
            <code className="ml-1 text-zinc-400">prepareLaunch()</code> mueve el stage a{' '}
            <em>launching</em>.
          </p>
        </AdminGuideStep>

        <AdminGuideStep step={9} title="Feedback & waitlists">
          <p>
            <strong className="text-zinc-300">Workspace feedback:</strong> el builder pega feedback
            manual y EXIST lo convierte en scope/tareas (mock hoy).
          </p>
          <p>
            <strong className="text-zinc-300">Public feedback:</strong> visitantes en /p/:slug pueden
            dejar comentarios (local state hoy).
          </p>
          <p>
            <strong className="text-zinc-300">Plans waitlist:</strong> usuarios en Free pueden unirse
            a Builder/Studio waitlist desde Pricing.
          </p>
        </AdminGuideStep>
      </section>

      <section className="rounded-xl border border-exist-accent/20 bg-exist-accent/[0.04] p-5">
        <h3 className="text-sm font-medium text-white">Qué NO es EXIST</h3>
        <ul className="mt-3 space-y-1 text-sm text-exist-muted">
          <li>· No es un chatbot genérico</li>
          <li>· No es un editor de código</li>
          <li>· No es una red de posts random</li>
          <li>· No es solo un planificador de ideas</li>
        </ul>
        <p className="mt-4 text-sm text-zinc-400">
          El usuario controla el siguiente paso. EXIST recomienda y ejecuta solo tras confirmación.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/admin/network">
            <Button size="sm">Manage public Builds</Button>
          </Link>
          <Link to="/admin/ideas">
            <Button variant="secondary" size="sm">
              View Ideas
            </Button>
          </Link>
        </div>
      </section>
    </div>
  )
}
