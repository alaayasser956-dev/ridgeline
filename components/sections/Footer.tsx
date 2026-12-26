import { site } from "@/content/site";

export function Footer() {
  const { name, nav, contact, footer } = site;
  const link = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";
  return (
    <footer className="bg-mist py-16 lg:py-20">
      <div className="shell">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <p className="text-title">{name}</p>
          <nav aria-label="Footer">
            <ul>
              {[...nav.links, nav.cta].map((l) => (
                <li key={l.href}><a href={l.href} className={link}>{l.label}</a></li>
              ))}
            </ul>
          </nav>
          <address className="not-italic">
            <a href={contact.phoneHref} className={link}>{contact.phone}</a><br />
            <a href={`mailto:${contact.email}`} className={link}>{contact.email}</a>
            <p className="mt-2.5">{contact.address}</p>
            <p className="mt-2.5 text-small text-muted">{contact.note}</p>
          </address>
        </div>
        <p className="mt-14 border-t border-line pt-6 text-small text-muted">{footer.credit}</p>
      </div>
    </footer>
  );
}
