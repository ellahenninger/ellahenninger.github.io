import Arrow from '../components/Arrow';
import PageHead from '../components/PageHead';
import Reveal from '../components/Reveal';
import { teachingClasses } from './teachingData';

const institutions = [...new Set(teachingClasses.map(cls => cls.institution))];

export default function Teaching() {
  return (
    <div className="page teaching">
      <PageHead title="Courses Taught" />
      {institutions.map(institution => (
        <Reveal key={institution}>
          <section className="split">
            <h2>{institution}</h2>
            <ul>
              {teachingClasses
                .filter(cls => cls.institution === institution)
                .map(cls => (
                  <li className="entry" key={cls.title}>
                    <div className="entry-label">{cls.term}</div>
                    <div>
                      <h3 className="entry-title">{cls.title}</h3>
                      <p className="entry-text">{cls.description}</p>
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
