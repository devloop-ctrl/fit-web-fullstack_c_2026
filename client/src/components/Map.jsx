
import { useState } from "react";

const Map = () => {

    // University location
    const universityLocation = {
        lat: 23.58024,
        lng: 58.424993
    };

    const [location, setLocation] = useState(universityLocation);
    const [gyms, setGyms] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Show university location
    const handleUniversityLocation = () => {
        setLocation(universityLocation);
        setGyms([]);
        setError("");
    };

    // Get user's current location
    const handleMyLocation = () => {
        setError("");

        if (!navigator.geolocation) {
            setError("Location is not supported by your browser");
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocation({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                });

                setGyms([]);
            },
            () => {
                setError("Unable to get location. Please allow location access.");
            }
        );
    };

    // Search for 2 nearby gyms
    const handleShowGyms = async () => {
        setLoading(true);
        setError("");
        setGyms([]);

        try {
            const searchUrl =
                `https://nominatim.openstreetmap.org/search?format=json&q=gym&limit=10&viewbox=${location.lng - 0.06},${location.lat + 0.06},${location.lng + 0.06},${location.lat - 0.06}&bounded=1`;

            const response = await fetch(searchUrl);

            if (!response.ok) {
                throw new Error("Unable to search for gyms");
            }

            const data = await response.json();

            setGyms(data.slice(0, 2));

            if (data.length === 0) {
                setError("No gyms found nearby.");
            }

        } catch (err) {
            setError(err.message);
        }

        setLoading(false);
    };

    return (
        <section className="space-y-4">

            <h2 className="text-xl font-bold">
                Nearby Gyms
            </h2>

            {/* Google Map */}
            <iframe
                title="Location Map"
                width="100%"
                height="350"
                className="rounded"
                src={`https://maps.google.com/maps?q=${location.lat},${location.lng}&z=15&output=embed`}
            />

            {/* Buttons */}
            <div className="flex flex-wrap gap-3">

                <button
                    onClick={handleUniversityLocation}
                    className="bg-slate-900 text-white px-4 py-2 rounded"
                >
                    University Location
                </button>

                <button
                    onClick={handleMyLocation}
                    className="bg-blue-600 text-white px-4 py-2 rounded"
                >
                    My Location
                </button>

                <button
                    onClick={handleShowGyms}
                    disabled={loading}
                    className="bg-green-600 text-white px-4 py-2 rounded"
                >
                    {loading ? "Searching..." : "Show Gyms"}
                </button>

            </div>

            {/* Error */}
            {error && (
                <p className="text-red-500 text-sm">
                    {error}
                </p>
            )}

            {/* Gym Results */}
            <div className="space-y-2">

                {gyms.map((gym) => (
                    <div
                        key={gym.place_id}
                        className="border p-3 rounded"
                    >
                        <p className="font-bold">
                            {gym.name || gym.display_name.split(",")[0]}
                        </p>
                    </div>
                ))}

            </div>

        </section>
    );
};

export default Map;
