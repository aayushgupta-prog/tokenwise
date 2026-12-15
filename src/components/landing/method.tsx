const jobs = [
  {
    owner: "The language model",
    job: "Turns your description into form fields. If it is down, slow or wrong, you get the plain form.",
  },
  {
    owner: "Ordinary code",
    job: "Does every calculation and picks every recommendation. The same workload gives the same answer each time.",
  },
  {
    owner: "Published sources",
    job: "Back every price and quality tier, with a link and the date it was checked.",
  },
];

export function Method() {
  return (
    <section className="section-space">
      <div className="wrap">
        <h2 className="max-w-[20ch] text-title">
          AI fills in the form. Code does the maths.
        </h2>
        <dl className="mt-12 grid gap-8 md:grid-cols-3 md:gap-12">
          {jobs.map(({ owner, job }) => (
            <div key={owner}>
              <dt className="text-xl font-bold">{owner}</dt>
              <dd className="mt-2 text-lg text-muted">{job}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-14 max-w-[34ch] text-2xl leading-snug font-semibold tracking-tight md:text-3xl md:leading-snug">
          If your setup is already efficient, the report says so and stops
          there.
        </p>
      </div>
    </section>
  );
}
