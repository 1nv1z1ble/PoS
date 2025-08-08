
'use server';
/**
 * @fileOverview An address validation AI agent.
 *
 * - validateAddress - A function that checks if an address is within a given delivery radius.
 * - ValidateAddressOutput - The return type for the validateAddress function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { Client } from "@googlemaps/google-maps-services-js";

const ValidateAddressOutputSchema = z.object({
  isDeliverable: z.boolean().describe('Whether the address is within the delivery radius.'),
  distance: z.number().describe('The distance in miles from the restaurant.'),
  reason: z.string().optional().describe('Reason why address might not be deliverable.'),
});
export type ValidateAddressOutput = z.infer<typeof ValidateAddressOutputSchema>;

const RESTAURANT_ADDRESS = '12 Oak Tree Lane, Birmingham, B29 6HX, UK';
const DELIVERY_RADIUS_MILES = 3;

const mapsClient = new Client({});

async function getCoords(address: string) {
    try {
        const response = await mapsClient.geocode({
            params: {
                address: address,
                key: process.env.GOOGLE_MAPS_API_KEY!,
            },
        });
        if (response.data.status === 'OK' && response.data.results.length > 0) {
            return response.data.results[0].geometry.location;
        }
        throw new Error(`Geocoding failed for address: ${address}. Status: ${response.data.status}`);
    } catch (error) {
        console.error("Geocoding error:", error);
        throw new Error("Could not geocode address.");
    }
}

// Haversine formula to calculate distance between two lat/lng points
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


export async function validateAddress(customerAddress: string): Promise<ValidateAddressOutput> {
  try {
    // No need to add ", UK" here if the postcode is a UK postcode.
    // The google maps API is smart enough to figure it out, and adding it
    // can sometimes confuse it if the street name is common.

    const [restaurantCoords, customerCoords] = await Promise.all([
        getCoords(RESTAURANT_ADDRESS),
        getCoords(customerAddress),
    ]);

    const distance = getDistanceInMiles(
        restaurantCoords.lat, restaurantCoords.lng,
        customerCoords.lat, customerCoords.lng
    );

    if (distance <= DELIVERY_RADIUS_MILES) {
        return { isDeliverable: true, distance };
    } else {
        return { isDeliverable: false, distance, reason: 'Outside delivery radius' };
    }
  } catch (error: any) {
    return { isDeliverable: false, distance: -1, reason: error.message };
  }
}
