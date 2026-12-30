import Arrow from '../components/Arrow';
import PageHead from '../components/PageHead';
import RichText from '../components/RichText';
import Reveal from '../components/Reveal';
import { useContent } from '../content/context';

export default function Teaching() {
  const { classes } = useContent().teaching;
  const institutions = [...new Set(classes.map(cls => cls.institution))];

  return (
    <div className="page teaching">
      <PageHead title="Courses Taught" />
      {institutions.map(institution => (
        <Reveal key={institution}>
          <section className="split">
            <h2>{institution}</h2>
            <ul>
              {classes
                .filter(cls => cls.institution === institution)
                .map(cls => (
                  <li className="entry" key={cls.title}>
                    <div className="entry-label">{cls.term}</div>
                    <div>
                      <h3 className="entry-title">{cls.title}</h3>
                      <p className="entry-text"><RichText text={cls.description} linkClass="text-link" /></p>
                      {cls.link && (
                        <a href={cls.link} target="_blank" rel="noopener noreferrer">More info <Arrow external /></a>
                      )}
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        </Reveal>
      ))}
    </div>
  );
}
