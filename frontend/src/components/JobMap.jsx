import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { getJobCoordinates } from '../services/location'
import 'leaflet/dist/leaflet.css'

export default function JobMap({ jobs }) {
  const located = jobs.map(job => ({ job, coordinates: getJobCoordinates(job) })).filter(item => item.coordinates)
  if (!located.length) return <div className="empty-state"><h3>No mapped locations available</h3><p>Jobs without coordinates cannot be shown on the map.</p></div>
  const first = located[0].coordinates
  return <div className="job-map"><MapContainer key={`${first.latitude}-${first.longitude}`} center={[first.latitude, first.longitude]} zoom={10} scrollWheelZoom={false} aria-label="Map of job locations"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>{located.map(({ job, coordinates }) => <CircleMarker key={job.id || job._id} center={[coordinates.latitude, coordinates.longitude]} radius={9} pathOptions={{ color:'#2563eb', fillColor:'#2563eb', fillOpacity:.8 }}><Popup><strong>{job.title}</strong><br/>{job.location}<br/><Link to={`/jobs/${job.id || job._id}`}>View job</Link></Popup></CircleMarker>)}</MapContainer></div>
}
