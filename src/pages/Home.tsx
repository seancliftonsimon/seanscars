import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, MapPin, Clock } from "lucide-react";
import { currentSharemony as show } from "../data/currentSharemony";
import "./Home.css";

const Home = () => {
	const [curtainOpen, setCurtainOpen] = useState(false);

	useEffect(() => {
		const timer = setTimeout(() => setCurtainOpen(true), 300);
		return () => clearTimeout(timer);
	}, []);

	return (
		<div className="home">
			{/* Hero Section with Curtain Effect */}
			<section className={`hero ${curtainOpen ? "open" : ""}`}>
				<div className="curtain-left"></div>
				<div className="curtain-right"></div>

				<div className="hero-content">
					<h1 className="hero-title">
						The <span className="gold-text">7th Annual</span> Award Sharemony
					</h1>

					<div className="hero-details">
						<div className="detail-item">
							<Calendar size={20} />
							<time dateTime={show.isoDay}>{show.day}</time>
						</div>
						<div className="detail-item">
							<MapPin size={20} />
							<span>{show.venue}, Washington, DC</span>
						</div>
						<div className="detail-item">
							<Clock size={20} />
							<span>{show.schedule}</span>
						</div>
					</div>

					<div className="hero-actions">
						<Link to="/rsvp" className="btn btn-primary">
							RSVP
						</Link>
						<Link to="/info" className="btn">
							Event details
						</Link>
					</div>
				</div>

				<div className="hero-overlay"></div>
			</section>

			{/* Combined About and CTA Section */}
			<section className="section combined-section">
				<div className="container">
					<div className="combined-content">
						{/* About Section */}
						<div className="about-text fade-in">
							<h2>The Sharemony</h2>
							<p>
								The Seanscars return, alongside awards made up and presented by friends.
							</p>
							<p>
								Come cheer for your favorites, or claim a spot to present an award of your own.
							</p>
						</div>

						{/* CTA Section */}
						<div className="cta-content text-center">
							<h2 className="gold-text">Coming to the show?</h2>
							<p className="cta-text">
								Let us know if you can make it.
							</p>
							<Link to="/rsvp" className="btn btn-primary btn-large">
								RSVP Now
							</Link>
						</div>
					</div>
				</div>
			</section>
		</div>
	);
};

export default Home;
