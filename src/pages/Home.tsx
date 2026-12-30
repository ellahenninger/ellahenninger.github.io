import RichText from '../components/RichText';
import { useContent } from '../content/context';
import './Home.css';

export default function Home() {
  const { portrait, role, intro, interests } = useContent().home;

  return (
    <section className="page home">
      <img className="home-photo" src={portrait} alt="Ella Henninger" width={1200} height={1288} fetchPriority="high" />
      <div className="home-text">
        <h1>Ella Henninger</h1>
        <p className="home-role">{role}</p>
        <p className="home-intro"><RichText text={intro} linkClass="text-link" /></p>
        <ul className="home-interests" aria-label="Research interests">
          {interests.map(interest => (
            <li key={interest}>{interest}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
