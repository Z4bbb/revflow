type PhotoProps = {
  /** File name in public/images, without the width and extension. */
  name: string
  widths: [number, number]
  /** Height of the smaller file. */
  height: number
  alt: string
  sizes: string
  className?: string
  /** For the one image that is on screen when the page opens. */
  eager?: boolean
}

export function Photo({ name, widths, height, alt, sizes, className = '', eager }: PhotoProps) {
  const url = (width: number) => `${import.meta.env.BASE_URL}images/${name}-${width}.webp`

  return (
    <img
      src={url(widths[0])}
      srcSet={widths.map((width) => `${url(width)} ${width}w`).join(', ')}
      sizes={sizes}
      width={widths[0]}
      height={height}
      alt={alt}
      decoding="async"
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      className={className}
    />
  )
}
