/**
 * Login-screen wordmark.
 *
 * Stock Payload puts a bare email/password form on flat grey with no
 * indication of which system you are signing into. Staff who also have the
 * live site and the analytics console open need one glance to know.
 */
export function BeforeLogin() {
  return (
    <div className="nd-login">
      <p className="nd-login__mark">
        News<em>odaya</em>
      </p>
      <p className="nd-login__tag">संपादकीय डेस्क · सच की पहली किरण</p>
    </div>
  )
}

export default BeforeLogin
