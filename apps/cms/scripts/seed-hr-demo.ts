/**
 * Made-up job applications for working on the hiring portal locally.
 *
 * Every name, email and phone number here is invented. Never seed a local
 * database from production rows.
 *
 * Creates about 120 applications across three roles that are not closed and
 * one closed role already in the local database, including the awkward cases
 * the portal has to handle: a repeat applicant, a Word resume, a cover letter
 * file, a very long name and filename, missing optional values, a mixed-case
 * email, notes, every stage, and one application whose personal data was
 * removed by the retention purge.
 *
 * SAFETY: refuses to run unless the database is on this machine and R2 is not
 * configured (so no file leaves the machine), and needs --yes. Rows it creates
 * carry `source: 'seed-hr-demo'`; --reset deletes those rows and their files
 * first, and touches nothing else.
 *
 * With HR_DEMO_PASSWORD set in apps/cms/.env it also keeps two made-up sign-ins
 * for the portal: hr.demo@example.com (role hr) and author.demo@example.com
 * (role author, which the portal must refuse).
 *
 * Run from apps/cms:
 *   pnpm exec tsx --env-file=.env scripts/seed-hr-demo.ts --yes
 *   pnpm exec tsx --env-file=.env scripts/seed-hr-demo.ts --yes --reset
 */
import assert from 'node:assert/strict';

import config from '@payload-config';
import { type BasePayload, getPayload } from 'payload';

import { deleteApplicationFiles } from '../src/payload/lib/careers/application-files';
import type { ApplicationStage } from '../src/payload/lib/careers/stages';

const SOURCE = 'seed-hr-demo';
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const DOCX = Buffer.from(
  'UEsDBBQAAAAIAOKFmV15bjPX6AAAAK0BAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbH1QyU7DMBD9FWuuKHHggBCK0wPLETiUDxjZk8SqN3nc0v49Tlt6QIXjzFv1+tXeO7GjzDYGBbdtB4KCjsaGScHn+rV5AMEFg0EXAyk4EMNq6NeHRCyqNrCCuZT0KCXrmTxyGxOFiowxeyz1zJNMqDc4kbzrunupYygUSlMWDxj6Zxpx64p42df3qUcmxyCeTsQlSwGm5KzGUnG5C+ZXSnNOaKvyyOHZJr6pBJBXExbk74Cz7r0Ok60h8YG5vKGvLPkVs5Em6q2vyvZ/mys94zhaTRf94pZy1MRcF/euvSAebfjpL49zD99QSwMEFAAAAAgA4oWZXZv9N+qtAAAAKQEAAAsAAABfcmVscy8ucmVsc43POw7CMAwG4KtE3mlaBoRQ0y4IqSsqB7ASN61oHkrCo7cnAwNFDIy2f3+W6/ZpZnanECdnBVRFCYysdGqyWsClP232wGJCq3B2lgQsFKFt6jPNmPJKHCcfWTZsFDCm5A+cRzmSwVg4TzZPBhcMplwGzT3KK2ri27Lc8fBpwNpknRIQOlUB6xdP/9huGCZJRydvhmz6ceIrkWUMmpKAhwuKq3e7yCzwpuarF5sXUEsDBBQAAAAIAOKFmV0X9stttQAAAPcAAAARAAAAd29yZC9kb2N1bWVudC54bWxFjjFuwzAMRa9CaI/ldigKw3a2bp2aHoCV2MSARAoiEze3r5QOXd4HQfB9zsefnOBGVTfhxT0NowPiIHHj8+I+T2+HVwdqyBGTMC3uTuqO67xPUcI1Exs0Aeu0L+5iVibvNVwoow5SiNvuW2pGa2M9+11qLFUCqTZ/Tv55HF98xo1dV35JvPcsHbXD1g/MJRFU0tY2wDtGOlwLRDSEpoYkARMYqTXjMPt+01kfLA/+ef3/z+svUEsBAhQDFAAAAAgA4oWZXXluM9foAAAArQEAABMAAAAAAAAAAAAAAIABAAAAAFtDb250ZW50X1R5cGVzXS54bWxQSwECFAMUAAAACADihZldm/036q0AAAApAQAACwAAAAAAAAAAAAAAgAEZAQAAX3JlbHMvLnJlbHNQSwECFAMUAAAACADihZldF/bLbbUAAAD3AAAAEQAAAAAAAAAAAAAAgAHvAQAAd29yZC9kb2N1bWVudC54bWxQSwUGAAAAAAMAAwC5AAAA0wIAAAAA',
  'base64',
);

const FIRST = ['Asha', 'Imran', 'Meera', 'Rohan', 'Kavya', 'Arjun', 'Sana', 'Vikram', 'Nisha', 'Dev', 'Tara', 'Kabir', 'Leela', 'Farhan', 'Ishita', 'Nikhil', 'Pooja', 'Zoya', 'Aditya', 'Maya', 'Omar', 'Riya', 'Samir', 'Anika'];
const LAST = ['Verma', 'Qureshi', 'Pillai', 'Deshmukh', 'Iyer', 'Banerjee', 'Sheikh', 'Rao', 'Kulkarni', 'Fernandes', 'Mehta', 'Nair', 'Chatterjee', 'Gill', 'Joshi', 'Menon', 'Bose', 'DSouza', 'Patil'];
const CITIES = ['Pune', 'Bengaluru', 'Hyderabad', 'Mumbai', 'Chennai', 'Delhi NCR', 'Kochi', 'Ahmedabad', 'Singapore', 'Dubai'];
const HEARD = ['LinkedIn', 'Referral', 'Company website', 'Naukri', 'A friend at CleanStart', 'Job fair'];
const NOTES = ['Strong Kubernetes background. Call Monday.', 'Notice period 60 days.', 'Asked about remote work.', 'Good cover letter, thin on production experience.'];

const escapePdfText = (text: string): string => text.replace(/[^\x20-\x7E]/g, '?').replace(/[\\()]/g, '\\$&');

/** A one-page PDF with a few lines of text, so the portal's viewer has something real to show. */
const resumePdf = (lines: string[]): Buffer => {
  const text = lines.map((line, i) => `BT /F1 ${i === 0 ? 20 : 11} Tf 56 ${770 - i * 26} Td (${escapePdfText(line)}) Tj ET`).join('\n');
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${text.length}>>\nstream\n${text}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ];
  let body = '%PDF-1.4\n';
  const offsets = objects.map((object, i) => {
    const at = body.length;
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return at;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  return Buffer.from(`${body}trailer\n<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`, 'latin1');
};

const stageFor = (i: number): ApplicationStage => {
  if (i === 11) return 'offer';
  if (i === 17) return 'hired';
  if (i % 41 === 9) return 'interview';
  if (i % 19 === 3) return 'shortlisted';
  if (i % 23 === 5) return 'rejected';
  if (i % 29 === 7) return 'on_hold';
  return 'new';
};

type Job = { id: number; title?: string | null; hiringStatus?: string | null };
type Person = { firstName: string; lastName: string; email: string };

const main = async (): Promise<void> => {
  assert.ok(process.argv.includes('--yes'), 'pass --yes to create made-up applications in the local database');
  assert.match(process.env.DATABASE_URI ?? '', /@(localhost|127\.0\.0\.1)[:/]/, 'refusing to run: the database is not on this machine');
  assert.equal(process.env.R2_BUCKET ?? '', '', 'refusing to run: R2 is configured, and files must stay on this machine');
  const payload: BasePayload = await getPayload({ config });

  if (process.argv.includes('--reset')) {
    const old = await payload.find({ collection: 'career-applications', where: { source: { equals: SOURCE } }, pagination: false, depth: 0, overrideAccess: true });
    for (const doc of old.docs) {
      await deleteApplicationFiles(payload, doc, 'demo seed reset');
      await payload.delete({ collection: 'career-applications', id: doc.id, overrideAccess: true });
    }
    console.log(`removed ${old.docs.length} earlier demo applications`);
  }

  const password = process.env.HR_DEMO_PASSWORD;
  if (password) {
    for (const account of [
      { email: 'hr.demo@example.com', name: 'Demo HR', roles: ['hr' as const] },
      { email: 'author.demo@example.com', name: 'Demo Author', roles: ['author' as const] },
    ]) {
      const existing = await payload.find({ collection: 'users', where: { email: { equals: account.email } }, limit: 1, depth: 0, overrideAccess: true });
      const data = { ...account, password, enabled: true };
      if (existing.docs[0]) await payload.update({ collection: 'users', id: existing.docs[0].id, data, overrideAccess: true });
      else await payload.create({ collection: 'users', data, overrideAccess: true });
    }
    console.log('demo sign-ins ready: hr.demo@example.com and author.demo@example.com');
  }
  if (process.argv.includes('--users-only')) return;

  const jobs = (await payload.find({ collection: 'jobs', pagination: false, depth: 0, sort: 'id', overrideAccess: true })).docs as Job[];
  const active = jobs.filter((job) => job.hiringStatus !== 'closed').slice(0, 3);
  const closed = jobs.find((job) => job.hiringStatus === 'closed');
  assert.equal(active.length, 3, 'needs three jobs that are not closed in the local database');

  const now = Date.now();
  let seq = 0;
  const upload = async (name: string, data: Buffer, mimetype: string): Promise<number> => {
    seq += 1;
    const stem = name.replace(/\.[^.]+$/, '');
    const extension = name.slice(stem.length);
    // The sequence keeps filenames unique, as the apply endpoint's own suffix does.
    const created = await payload.create({ collection: 'resumes', data: {}, file: { data, mimetype, name: `${stem}-${seq}${extension}`, size: data.length }, overrideAccess: true });
    return created.id;
  };

  const apply = async (
    job: Job,
    i: number,
    person: Person,
    over: { stage?: ApplicationStage; minutesAgo?: number; docx?: boolean; coverLetterFile?: boolean; bare?: boolean; filename?: string; notes?: string } = {},
  ): Promise<void> => {
    const fullName = `${person.firstName} ${person.lastName}`;
    const role = job.title ?? `Job ${job.id}`;
    const resume = over.docx
      ? await upload(`${person.firstName}_${person.lastName}_CV.docx`, DOCX, DOCX_MIME)
      : await upload(
          over.filename ?? `${person.firstName}_${person.lastName}_Resume.pdf`,
          resumePdf([fullName, `Applying for: ${role}`, person.email, 'Sample resume. Made-up data for local testing.', `${3 + (i % 9)} years of experience.`]),
          'application/pdf',
        );
    const coverLetterFile = over.coverLetterFile
      ? await upload(`${person.firstName}_cover_letter.pdf`, resumePdf([`Cover letter: ${fullName}`, 'Sample cover letter. Made-up data.']), 'application/pdf')
      : undefined;
    const stage = over.stage ?? stageFor(i);
    const minutesAgo = over.minutesAgo ?? i * i * 4 + i * 13 + 6;
    const appliedAt = new Date(now - minutesAgo * 60_000).toISOString();
    await payload.create({
      collection: 'career-applications',
      data: {
        job: job.id,
        jobTitleSnapshot: role,
        jobLocationSnapshot: i % 3 === 0 ? 'Remote' : 'Pune, India',
        firstName: person.firstName,
        lastName: person.lastName,
        email: person.email,
        phone: over.bare ? null : `+9198${String(10_000_000 + i * 7919).slice(-8)}`,
        location: over.bare ? null : CITIES[i % CITIES.length],
        howDidYouHear: over.bare ? null : HEARD[i % HEARD.length],
        linkedinUrl: over.bare || i % 3 === 1 ? null : `https://www.linkedin.com/in/${person.firstName}-${person.lastName}-${i}`.toLowerCase(),
        coverLetter: i % 4 === 0 ? `I would like to apply for ${role}. This is a made-up cover letter for local testing.\n\nRegards,\n${fullName}` : null,
        resume,
        coverLetterFile,
        stage,
        hrNotes: over.notes ?? (stage !== 'new' && i % 2 === 0 ? NOTES[i % NOTES.length] : null),
        stageChangedAt: stage === 'new' ? null : new Date(now - Math.floor(minutesAgo / 2) * 60_000).toISOString(),
        source: SOURCE,
        createdAt: appliedAt,
      },
      overrideAccess: true,
    });
  };

  const person = (i: number): Person => {
    const firstName = FIRST[i % FIRST.length] ?? 'Sample';
    const lastName = LAST[(i * 7) % LAST.length] ?? 'Person';
    return { firstName, lastName, email: `${firstName}.${lastName}${i}@example.com`.toLowerCase() };
  };

  const plan: [Job, number][] = [
    [active[0] as Job, 70],
    [active[1] as Job, 30],
    [active[2] as Job, 12],
  ];
  let i = 0;
  for (const [job, count] of plan) {
    for (let n = 0; n < count; n += 1, i += 1) await apply(job, i, person(i));
  }
  if (closed) for (let n = 0; n < 8; n += 1, i += 1) await apply(closed, i, person(i), { minutesAgo: 60 * 24 * (50 + n) });

  // The awkward cases, all on the first role so they are easy to find.
  const first = active[0] as Job;
  const repeat = { firstName: 'Imran', lastName: 'Qureshi', email: 'imran.qureshi.repeat@example.com' };
  await apply(first, 200, repeat, { minutesAgo: 15, stage: 'new' });
  await apply(first, 201, repeat, { minutesAgo: 60 * 24 * 3, stage: 'rejected', notes: 'Applied before. Not enough production experience then.' });
  await apply(active[1] as Job, 202, repeat, { minutesAgo: 60 * 24 * 5, stage: 'new' });
  await apply(first, 203, { firstName: 'Meera', lastName: 'Pillai', email: 'meera.pillai.docx@example.com' }, { minutesAgo: 18, docx: true, bare: true });
  await apply(first, 204, { firstName: 'Asha', lastName: 'Verma', email: 'Asha.Verma@Example.com' }, { minutesAgo: 12, coverLetterFile: true });
  await apply(
    first,
    205,
    { firstName: 'Venkata Subrahmanya Lakshminarasimhan', lastName: 'Chandrasekaran-Ramanathan', email: 'venkata.subrahmanya.lakshminarasimhan.chandrasekaran@example.com' },
    { minutesAgo: 25, filename: 'Venkata_Subrahmanya_Lakshminarasimhan_Chandrasekaran_Ramanathan_Senior_DevOps_Engineer_Resume_Final_v7_updated.pdf' },
  );

  // One application past retention: personal data and resume already removed.
  await payload.create({
    collection: 'career-applications',
    data: {
      job: first.id,
      jobTitleSnapshot: first.title ?? `Job ${first.id}`,
      stage: 'rejected',
      source: SOURCE,
      piiRedactedAt: new Date(now - 86_400_000).toISOString(),
      createdAt: new Date(now - 400 * 86_400_000).toISOString(),
    },
    overrideAccess: true,
  });

  const total = await payload.count({ collection: 'career-applications', where: { source: { equals: SOURCE } }, overrideAccess: true });
  console.log(`created ${total.totalDocs} demo applications across ${plan.length + (closed ? 1 : 0)} roles`);
};

main().then(
  () => process.exit(0),
  (err: unknown) => {
    console.error(err);
    process.exit(1);
  },
);
