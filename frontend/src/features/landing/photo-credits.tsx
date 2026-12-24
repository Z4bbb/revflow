import type { ReactNode } from 'react'

const commons = 'https://commons.wikimedia.org/wiki/File:'

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="underline underline-offset-4">
      {children}
    </a>
  )
}

/** Two of the photos are CC BY, which requires visible credit. Keep in step with IMAGE_ATTRIBUTIONS.md. */
export function PhotoCredits() {
  return (
    <details className="mt-10 border-t border-white/30 pt-2 text-meta">
      <summary className="w-fit cursor-pointer py-3 font-semibold">Photo credits</summary>
      <ul className="max-w-[48rem] space-y-2 pb-2 break-words">
        <li>
          Colored paper:{' '}
          <Out href={`${commons}Coloured_Cards_and_Envelopes_(3859554453).jpg`}>“Coloured Cards and Envelopes”</Out> by
          Tony Hisgett, <Out href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</Out>.
        </li>
        <li>
          Copier:{' '}
          <Out href={`${commons}Konica_Minolta_Bizhub_C454e_photocopier.jpg`}>
            “Konica Minolta Bizhub C454e photocopier”
          </Out>{' '}
          by Baron Maddock, <Out href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Out>.
        </li>
        <li>
          Binders, and desk and chair (two crops): <Out href={`${commons}Statistikaamet.jpg`}>“Statistikaamet”</Out> by
          Liilia Moroz, CC0.
        </li>
        <li>Forklift and pallet racking: US Federal Emergency Management Agency, public domain.</li>
      </ul>
      <p className="max-w-[48rem] pb-2">
        The photos were cropped and lightly color-adjusted. A sticker on the forklift was blurred.
      </p>
    </details>
  )
}
