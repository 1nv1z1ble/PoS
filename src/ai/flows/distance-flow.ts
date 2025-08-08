
'use server';
/**
 * @fileOverview A distance and delivery fee calculation agent.
 *
 * - getDistanceAndFee - A function that calculates the distance to an address and determines the delivery fee.
 * - DistanceFeeInput - The input type for the getDistanceAndFee function.
 * - DistanceFeeOutput - The return type for the getDistanceAndFee function.
 */
import 'dotenv/config';
import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { Client, GeocodeResponse, GeocodeStatus } from "@googlemaps/google-maps-services-js";
import { memoize } from 'lodash';

const RESTAURANT_ADDRESS = '12 Oak Tree Lane, Birmingham, B29 6HX, UK';
const DELIVERY_RADIUS_MILES = 3;

const mapsClient = new Client({});

const DistanceFeeInputSchema = z.object({
  address: z.string(),
  postcode: z.string(),
});
export type DistanceFeeInput = z.infer<typeof DistanceFeeInputSchema>;

const DistanceFeeOutputSchema = z.object({
  distanceMiles: z.number().optional(),
  deliveryFee: z.number().optional(),
  error: z.string().optional(),
});
export type DistanceFeeOutput = z.infer<typeof DistanceFeeOutputSchema>;

async function getCoordsUncached(address: string): Promise<{ lat: number; lng: number }> {
    try {
        const response: GeocodeResponse = await mapsClient.geocode({
            params: {
                address: address,
                key: process.env.GOOGLE_MAPS_API_KEY!,
            },
        });
        if (response.data.status === 'OK' && response.data.results.length > 0) {
            return response.data.results[0].geometry.location;
        }
        // Provide a more specific error message
        throw new Error(`Address not found. Status: ${response.data.status}. ${response.data.error_message || ''}`);
    } catch (error: any) {
        console.error("Geocoding error:", error.message);
        throw new Error("Could not geocode address.");
    }
}

const getCoords = memoize(getCoordsUncached);

function getDistanceInMiles(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 3959; // Radius of the Earth in miles
  const toRad = (value: number) => (value * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const radLat1 = toRad(lat1);
  const radLat2 = toRad(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(radLat1) * Math.cos(radLat2) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c;
}

function getDeliveryFee(distanceMiles: number): number | null {
    if (distanceMiles > DELIVERY_RADIUS_MILES) {
        return null; // Delivery unavailable
    }
    if (distanceMiles <= 1) {
        return 1.99;
    }
    if (distanceMiles <= 2) {
        return 2.99;
    }
    if (distanceMiles <= 3) {
        return 3.99;
    }
    return null;
}

const distanceFlow = ai.defineFlow(
  {
    name: 'distanceFlow',
    inputSchema: DistanceFeeInputSchema,
    outputSchema: DistanceFeeOutputSchema,
  },
  async ({ address, postcode }) => {
    try {
      const fullAddress = `${address}, ${postcode}, UK`;
      
      const [restaurantCoords, customerCoords] = await Promise.all([
          getCoords(RESTAURANT_ADDRESS),
          getCoords(fullAddress),
      ]);

      const distanceMiles = getDistanceInMiles(
          restaurantCoords.lat, restaurantCoords.lng,
          customerCoords.lat, customerCoords.lng
      );
      
      const deliveryFee = getDeliveryFee(distanceMiles);

      if (deliveryFee === null) {
          return { error: 'Delivery is unavailable to this address.' };
      }

      return { distanceMiles, deliveryFee };
    } catch (error: any) {
      return { error: error.message || "An unknown error occurred." };
    }
  }
);


export async function getDistanceAndFee(input: DistanceFeeInput): Promise<DistanceFeeOutput> {
    return distanceFlow(input);
}
