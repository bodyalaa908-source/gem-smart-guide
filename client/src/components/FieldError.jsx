// Inline validation message, announced politely by screen readers; renders nothing when there is no error.
export default function FieldError({ name, message }) {
  if (!message) return null;
  return <span id={`${name}-error`} role="alert" className="mt-1 block text-xs text-red-700">{message}</span>;
}
