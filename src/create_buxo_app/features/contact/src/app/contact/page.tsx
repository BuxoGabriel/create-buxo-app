import Container from '@/components/container';
import JsonLd from '@/components/json-ld';
import PageHeader from '@/components/page-header';
import { CONTACT_PATH } from '@/lib/contact';
import { type PageInfo, pageMetadata } from '@/lib/metadata';
import { webPageLd } from '@/lib/structured-data';
import ContactForm from './contact-form';

const PAGE = {
  title: 'Contact',
  description: 'Send us a message and we will get back to you by email.',
  path: CONTACT_PATH,
} satisfies PageInfo;

export const metadata = pageMetadata(PAGE);

export default function Contact() {
  return (
    <Container className="pb-16">
      <PageHeader title={PAGE.title} description={PAGE.description} />
      <ContactForm />
      <JsonLd data={webPageLd(PAGE)} />
    </Container>
  );
}
