import type { ComponentProps } from 'react'
import { buttonClasses, type ButtonSize, type ButtonVariant } from './button-styles'

type ButtonProps = ComponentProps<'button'> & { variant: ButtonVariant; size: ButtonSize }

export function Button({ variant, size, type = 'button', className = '', ...rest }: ButtonProps) {
  return <button type={type} className={`${buttonClasses(variant, size)} ${className}`} {...rest} />
}
