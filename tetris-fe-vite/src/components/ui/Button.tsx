import type { ComponentProps } from 'react';
import { buttonClass, type ButtonTone } from './button-class';

export default function Button({
  tone,
  className = '',
  ...props
}: ComponentProps<'button'> & { tone?: ButtonTone }) {
  return <button type="button" className={`${buttonClass(tone)} ${className}`} {...props} />;
}
