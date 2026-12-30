import HazyPhoto from '../components/HazyPhoto';
import ellaImg from '../assets/ella-henninger3-web.jpg';
import './Home.css';

const interests = [
  'Environmental attitudes',
  'Air pollution',
  'Political trust',
  'Majority World',
  'Survey research',
];

export default function Home() {
  return (
    <section className="page home">
      <HazyPhoto src={ellaImg} alt="Ella Henninger" width={1200} height={1288} />
      <div className="home-text">
        <h1>Ella Henninger</h1>
        <p className="home-role">Political Scientist<br />PhD Candidate at ETH Zurich</p>
        <p className="home-intro">
          Interested in the dynamics of environmental governance in diverse contexts, exploring which stakeholders shape government agendas and whose voices carry weight where, as well as how political trust shapes citizens’ support for environmental policies.
        </p>
        <ul className="home-interests" aria-label="Research interests">
          {interests.map(interest => (
            <li key={interest}>{interest}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
