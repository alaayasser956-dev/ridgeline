"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { pill } from "@/components/ui/PillLink";
import { Reveal } from "@/components/ui/Reveal";
import { site } from "@/content/site";
import { isEmail, isUkPhone, parsePostcode, submitQuote, type QuoteRequest } from "@/lib/quote";

const EMPTY: QuoteRequest = { need: "", postcode: "", name: "", phone: "", email: "" };
type Errors = Partial<Record<keyof QuoteRequest | "form", string>>;

export function Quote() {
  const q = site.quote;
  const [step, setStep] = useState(0); // 0-2 questions, 3 done
  const [data, setData] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Move focus to each new question, but never on first load.
  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [step]);

  const goTo = (n: number) => {
    moved.current = true;
    setErrors({});
    setStep(n);
  };
  const set = (k: keyof QuoteRequest) => (v: string) => {
    setData((d) => ({ ...d, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const showErrors = (found: Errors) => {
      setErrors(found);
      form.querySelector<HTMLInputElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
    };
    if (step === 1) {
      const postcode = parsePostcode(data.postcode);
      if (!postcode) return showErrors({ postcode: data.postcode.trim() ? q.postcode.invalid : q.postcode.empty });
      set("postcode")(postcode);
      return goTo(2);
    }
    const found: Errors = {};
    if (!data.name.trim()) found.name = q.contact.errors.name;
    if (!isUkPhone(data.phone)) found.phone = q.contact.errors.phone;
    if (!isEmail(data.email)) found.email = q.contact.errors.email;
    if (Object.keys(found).length) return showErrors(found);
    setBusy(true);
    try {
      await submitQuote(data);
      goTo(3);
    } catch {
      setErrors({ form: q.failed });
    } finally {
      setBusy(false);
    }
  };

  const question = [q.need.question, q.postcode.question, q.contact.question, q.done.title][step];
  const back = (
    <button type="button" onClick={() => goTo(step - 1)} className="min-h-11 px-3 text-ink underline-offset-4 hover:underline">
      {q.back}
    </button>
  );

  return (
    <section id="quote" aria-labelledby="quote-title" className="bg-white py-section">
      <div className="shell">
        <Reveal>
          <h2 id="quote-title" className="text-center text-section text-balance">{q.title}</h2>
        </Reveal>
        <div className="mx-auto mt-14 min-h-[480px] max-w-[560px] lg:mt-20">
          <div
            role="progressbar" aria-label={q.stepLabel(Math.min(step + 1, 3), 3)}
            aria-valuemin={0} aria-valuemax={3} aria-valuenow={step}
            className="h-0.5 overflow-hidden bg-line"
          >
            <div className="h-full origin-left bg-accent transition-transform duration-500 ease-out-soft" style={{ transform: `scaleX(${Math.min(step + 1, 3) / 3})` }} />
          </div>

          <div key={step} className={moved.current ? "rise" : ""}>
            <h3 ref={heading} tabIndex={-1} className="mt-10 text-title outline-none">{question}</h3>

            {step === 0 && (
              <div className="mt-7 grid gap-3">
                {q.need.options.map((o) => (
                  <button
                    key={o} type="button" aria-pressed={data.need === o}
                    onClick={() => { set("need")(o); goTo(1); }}
                    className="min-h-16 rounded-[18px] border border-line px-6 text-left text-lead transition-colors hover:border-ink aria-pressed:border-accent"
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}

            {(step === 1 || step === 2) && (
              <form noValidate onSubmit={submit} className="mt-7">
                {step === 1 ? (
                  <Field
                    name="postcode" label={q.postcode.label} value={data.postcode} onChange={set("postcode")}
                    error={errors.postcode} autoComplete="postal-code" placeholder={q.postcode.placeholder} className="uppercase placeholder:normal-case"
                  />
                ) : (
                  <div className="grid gap-5">
                    <Field name="name" label={q.contact.name} value={data.name} onChange={set("name")} error={errors.name} autoComplete="name" />
                    <Field name="phone" type="tel" label={q.contact.phone} value={data.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" />
                    <Field name="email" type="email" label={q.contact.email} value={data.email} onChange={set("email")} error={errors.email} autoComplete="email" />
                  </div>
                )}
                {errors.form && <p role="alert" className="mt-5 font-semibold">{errors.form}</p>}
                <div className="mt-8 flex items-center justify-between">
                  {back}
                  <button type="submit" disabled={busy} className={pill}>
                    {step === 1 ? q.next : busy ? q.sending : q.submit}
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <>
                <p className="mt-3 text-lead text-muted">{q.done.line}</p>
                <button
                  type="button" onClick={() => { setData(EMPTY); goTo(0); }}
                  className="mt-7 min-h-11 text-accent underline-offset-4 hover:underline"
                >
                  {q.done.again}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Field({
  name, label, value, onChange, error, type = "text", className = "", ...rest
}: {
  name: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  className?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={`q-${name}`} className="block text-small text-muted">{label}</label>
      <input
        id={`q-${name}`} name={name} type={type} value={value} required
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error} aria-describedby={error ? `q-${name}-error` : undefined}
        className={`mt-2 h-14 w-full rounded-[14px] border border-field bg-white px-5 text-lead placeholder:text-muted aria-invalid:border-2 aria-invalid:border-ink ${className}`}
        {...rest}
      />
      {error && <p id={`q-${name}-error`} role="alert" className="mt-2 text-small font-semibold">{error}</p>}
    </div>
  );
}
