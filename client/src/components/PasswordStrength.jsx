const scorePassword = (value = '') => {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/[0-9]/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.min(score, 4);
};

const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
const colors = ['#e9e9e9', '#d63a3a', '#e39b23', '#4a9d68', '#177245'];

export default function PasswordStrength({ value }) {
  const score = scorePassword(value);
  if (!value) return null;
  return (
    <div className="strength">
      <div className="strength-bars">
        {[1, 2, 3, 4].map((step) => (
          <i key={step} style={{ background: step <= score ? colors[score] : '#e9e9e9' }} />
        ))}
      </div>
      <div className="strength-label" style={{ color: colors[score] }}>
        Password strength: {labels[score]}
      </div>
    </div>
  );
}
