
import { NextRequest, NextResponse } from 'next/server';
import { getDistanceAndFee, type DistanceFeeInput } from '@/ai/flows/distance-flow';

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const input: DistanceFeeInput = await request.json();

    if (!input.address || !input.postcode) {
      return NextResponse.json({ error: 'Address and postcode are required.' }, { status: 400 });
    }

    const result = await getDistanceAndFee(input);

    if (result.error) {
        return NextResponse.json(result, { status: 400 });
    }
    
    return NextResponse.json(result);

  } catch (error: any) {
    console.error('API error in /api/distance:', error);
    return NextResponse.json({ error: error.message || 'An unknown error occurred.' }, { status: 500 });
  }
}
