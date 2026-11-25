import Image from 'next/image'
import Link from 'next/link'
import horizontalLogo from '../../../../web/public/brand/newsodaya-horizontal-globe.png'
import mark from '../../../../web/public/brand/newsodaya-mark.png'

export function Logo() {
  return (
    <Image
      className="nd-logo"
      src={horizontalLogo}
      alt="Newsodaya - Sach Ki Pahli Kiran"
      sizes="224px"
    />
  )
}

export function Icon() {
  return <Image className="nd-mark" src={mark} alt="" width={18} height={18} />
}

export function NavBrand() {
  return (
    <Link className="nd-navbrand" href="/admin" prefetch={false}>
      <Image className="nd-navbrand__logo" src={horizontalLogo} alt="Newsodaya" sizes="180px" />
      <span className="nd-navbrand__sub">Editorial CMS</span>
    </Link>
  )
}
