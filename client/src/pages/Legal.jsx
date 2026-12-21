import PageHeader from '../components/PageHeader';

const privacy = [
  ['What we store', 'Account details (name, email, phone), donor profile information, blood requests and notifications. Street addresses are stored privately and never appear in search results.'],
  ['How contact details are shared', 'Phone numbers and emails are only revealed to signed-in users when the donor has explicitly enabled contact sharing. Every reveal is logged and the donor is notified.'],
  ['Passwords', 'Passwords are hashed with bcrypt before storage. Plaintext passwords are never saved or logged.'],
  ['Your controls', 'You may update your profile, change availability, revoke contact consent, or ask an administrator to remove your account.'],
  ['Data handling', 'Use the platform only for lawful blood-donation coordination and share only information needed for a request.'],
];

const terms = [
  ['Purpose', 'BloodBridge supports voluntary donor discovery and request coordination. It is not a medical service, blood bank or emergency response system.'],
  ['Eligibility', 'Registration does not certify medical eligibility. All donors are screened by a licensed blood bank before donation.'],
  ['Accurate information', 'Users must provide truthful information. Misrepresentation or fraudulent requests may result in removal and flagging.'],
  ['Privacy and consent', 'Do not scrape, publish or misuse donor information. Contact donors respectfully and only for the stated purpose.'],
  ['Responsibility', 'Users are responsible for their actions on the platform and should rely on qualified medical professionals for medical decisions.'],
];

export default function Legal({ type }) {
  const isPrivacy = type === 'privacy';
  const rows = isPrivacy ? privacy : terms;
  return (
    <>
      <PageHeader
        title={isPrivacy ? 'Privacy policy' : 'Terms of service'}
        subtitle="Plain-language information about how this platform works."
        crumbs={[{ label: isPrivacy ? 'Privacy Policy' : 'Terms' }]}
      />
      <section className="section-sm">
        <div className="container-narrow">
          <div className="card" style={{ padding: 34 }}>
            {rows.map(([title, text], index) => (
              <div key={title} style={{ marginBottom: index === rows.length - 1 ? 0 : 26 }}>
                <h3 style={{ fontSize: 18, marginBottom: 8 }}>{title}</h3>
                <p className="text-muted" style={{ fontSize: 14.5 }}>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
