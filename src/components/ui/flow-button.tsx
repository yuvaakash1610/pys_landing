import type {AnchorHTMLAttributes, ButtonHTMLAttributes} from 'react'

type FlowButtonProps = {
  text?: string
  href?: string
  className?: string
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'>

export function FlowButton({text='Modern Button',href,className='',...props}:FlowButtonProps){
  const content=<><span className="flow-button-arrow flow-button-arrow-left" aria-hidden="true">→</span><span className="flow-button-text">{text}</span><span className="flow-button-orb" aria-hidden="true"/><span className="flow-button-arrow flow-button-arrow-right" aria-hidden="true">→</span></>
  if(href) return <a className={`flow-button ${className}`} href={href} {...props as AnchorHTMLAttributes<HTMLAnchorElement>}>{content}</a>
  return <button className={`flow-button ${className}`} {...props as ButtonHTMLAttributes<HTMLButtonElement>}>{content}</button>
}
