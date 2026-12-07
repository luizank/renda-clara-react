export default function NumberField({
  label,
  name,
  value,
  onChange,
  min,
  max,
  step = 'any',
  placeholder,
  hint,
  prefix,
  suffix,
  required = false,
}) {
  const input = (
    <>
      {prefix && <span className="input-prefix" aria-hidden="true">{prefix}</span>}
      <input
        id={name}
        name={name}
        type="number"
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        inputMode="decimal"
        required={required}
        value={value}
        onChange={onChange}
      />
      {suffix && <span className="input-suffix">{suffix}</span>}
    </>
  )

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className={suffix ? 'input-with-select' : 'input-wrap'}>{input}</div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}
