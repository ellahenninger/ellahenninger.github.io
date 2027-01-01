import { Link, useParams } from 'react-router-dom';
import Arrow from '../../components/Arrow';
import Authors from '../../components/Authors';
import RichText from '../../components/RichText';
import { useContent } from '../../content/context';
import NotFound from '../NotFound';
import './ArticlePage.css';

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const { projects } = useContent().research;
  const project = projects.find(p => p.link === `/research/${slug}`);

  if (!project) return <NotFound />;

  return (
    <article className="page article">
      <Link to="/research/" className="article-back"><Arrow /> All research</Link>
      <h1 className="page-title">{project.title}</h1>
      <section className="split">
        <h2>Authors</h2>
        <p><Authors names={project.authors} /></p>
      </section>
      <section className="split">
        <h2>{project.journal ? 'Journal' : 'Status'}</h2>
        <p>{project.journal ?? project.type}</p>
      </section>
      <section className="split">
        <h2>Abstract</h2>
        <p className="article-abstract"><RichText text={project.abstract} linkClass="text-link" /></p>
      </section>
    </article>
  );
}
