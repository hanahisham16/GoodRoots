
import React, { useEffect, useMemo, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const AI_API_URL = 'https://goodroots-ai-engine.vercel.app'

const pickupIcon = new L.DivIcon({
  className: '',
  html: '<div style="background:#285943;color:white;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 2px 8px #0003;font-size:16px;">P</div>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
})

const deliveryIcon = new L.DivIcon({
  className: '',
  html: '<div style="background:#3979c5;color:white;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 2px 8px #0003;font-size:16px;">D</div>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
})

function MapBounds({ deliveries, routes }) {
  const map = useMap()

  useEffect(() => {
    const points = deliveries.flatMap((delivery) => {
      const pickup = [
        delivery.pickupLatitude,
        delivery.pickupLongitude,
      ]

      const dropoff = [
        delivery.deliveryLatitude,
        delivery.deliveryLongitude,
      ]

      const routeCoordinates = routes[delivery.id]?.coordinates || []

      return [
        pickup,
        dropoff,
        ...routeCoordinates,
      ]
    })

    if (!points.length) return

    if (points.length === 1) {
      map.setView(points[0], 14)
      return
    }

    const bounds = L.latLngBounds(points)

    map.fitBounds(bounds, {
      padding: [40, 40],
      maxZoom: 16,
    })
  }, [map, deliveries, routes])

  return null
}

function VolunteerDeliveryMap({ deliveries = [] }) {
  const [routes, setRoutes] = useState({})
  const [routesLoading, setRoutesLoading] = useState(false)

  const validDeliveries = useMemo(
    () =>
      deliveries.filter((delivery) =>
        [
          delivery.pickupLatitude,
          delivery.pickupLongitude,
          delivery.deliveryLatitude,
          delivery.deliveryLongitude,
        ].every(
          (value) =>
            typeof value === 'number' && Number.isFinite(value),
        ),
      ),
    [deliveries],
  )

  // Get the real road route from the AI Engine using A*
  useEffect(() => {
    let isMounted = true

    const getRoutes = async () => {
      if (!validDeliveries.length) {
        setRoutes({})
        setRoutesLoading(false)
        return
      }

      setRoutesLoading(true)

      const routeResults = await Promise.all(
        validDeliveries.map(async (delivery) => {
          try {
            const response = await fetch(`${AI_API_URL}/route/search`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                start_latitude: delivery.pickupLatitude,
                start_longitude: delivery.pickupLongitude,
                goal_latitude: delivery.deliveryLatitude,
                goal_longitude: delivery.deliveryLongitude,
              }),
            })

            if (!response.ok) {
              throw new Error(`Route API error: ${response.status}`)
            }

            const data = await response.json()

            const coordinates =
              data?.algorithms?.a_star?.status === 'success'
                ? data.algorithms.a_star.coordinates
                : []

            const validCoordinates = Array.isArray(coordinates)
              ? coordinates.filter(
                  (point) =>
                    Array.isArray(point) &&
                    point.length === 2 &&
                    point.every(
                      (value) =>
                        typeof value === 'number' &&
                        Number.isFinite(value),
                    ),
                )
              : []

            return {
              id: delivery.id,
              coordinates: validCoordinates,
            }
          } catch (error) {
            console.error(
              `Could not get route for delivery ${delivery.id}:`,
              error,
            )

            return {
              id: delivery.id,
              coordinates: [],
            }
          }
        }),
      )

      if (isMounted) {
        const routesMap = {}

        routeResults.forEach((result) => {
          routesMap[result.id] = {
            coordinates: result.coordinates,
          }
        })

        setRoutes(routesMap)
        setRoutesLoading(false)
      }
    }

    getRoutes()

    return () => {
      isMounted = false
    }
  }, [validDeliveries])

  return (
    <section className="dashboard-section">
      <div className="section-title-row">
        <div>
          <h2>Delivery locations</h2>
          <p>
            Pickup and drop-off locations with AI-generated road routes.
          </p>
        </div>
      </div>

      <div
        style={{
          height: '420px',
          width: '100%',
          borderRadius: '16px',
          overflow: 'hidden',
          border: '1px solid #e2e8f0',
        }}
      >
        <MapContainer
          center={[30.7865, 31.0004]}
          zoom={13}
          scrollWheelZoom
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapBounds
            deliveries={validDeliveries}
            routes={routes}
          />

          {validDeliveries.map((delivery) => {
            const pickup = [
              delivery.pickupLatitude,
              delivery.pickupLongitude,
            ]

            const dropoff = [
              delivery.deliveryLatitude,
              delivery.deliveryLongitude,
            ]

            const roadCoordinates =
              routes[delivery.id]?.coordinates || []

            const hasRoadRoute = roadCoordinates.length > 1

            return (
              <React.Fragment key={delivery.id}>
                <Marker
                  position={pickup}
                  icon={pickupIcon}
                >
                  <Popup>
                    <strong>Pickup location</strong>
                    <br />
                    {delivery.donation?.name}
                    <br />
                    {delivery.pickupLocation}
                  </Popup>
                </Marker>

                <Marker
                  position={dropoff}
                  icon={deliveryIcon}
                >
                  <Popup>
                    <strong>Delivery location</strong>
                    <br />
                    {delivery.charity?.organization}
                    <br />
                    {delivery.deliveryLocation}
                  </Popup>
                </Marker>

                <Polyline
                  positions={
                    hasRoadRoute
                      ? roadCoordinates
                      : [pickup, dropoff]
                  }
                  pathOptions={{
                    color: hasRoadRoute ? '#285943' : '#94a3b8',
                    weight: 4,
                    opacity: 0.9,
                    dashArray: hasRoadRoute ? undefined : '8 8',
                  }}
                />
              </React.Fragment>
            )
          })}
        </MapContainer>
      </div>

      <div className="flex flex-wrap gap-4 mt-3 text-sm">
        <span>🟢 P = Pickup</span>
        <span>🔵 D = Delivery</span>
        <span>🟩 Solid line = AI A* road route</span>
        <span>⬜ Dashed line = Direct fallback</span>
      </div>

      {routesLoading && (
        <p className="quiet-note mt-3">
          Finding the best road routes...
        </p>
      )}

      {!validDeliveries.length && (
        <p className="quiet-note mt-3">
          No delivery locations with saved coordinates are available yet.
        </p>
      )}
    </section>
  )
}

export default VolunteerDeliveryMap
