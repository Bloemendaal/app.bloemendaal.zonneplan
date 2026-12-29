import type Homey from "homey/lib/Homey.js";
import Authenticatable from "./authenticatable.mjs";
import type { DateString, Integer, Money, Response } from "./types.mjs";

interface MoneyAmount {
	amount: Money;
}

interface EnergyVolume {
	wh: Integer;
}

interface GasVolume {
	dm3: Integer;
}

interface FlexCosts {
	flex_costs: MoneyAmount;
}

interface AssetCosts {
	costs: FlexCosts[];
	aggregate: FlexCosts;
}

export interface EnergysupplyCostsResponse {
	usage_costs: {
		electricity_costs: {
			delivery_volume: EnergyVolume;
			delivery_measured_volume: EnergyVolume;
			delivery_costs: MoneyAmount;
			delivery_costs_tax_excluded: MoneyAmount;
			delivery_measured_costs_tax_excluded: MoneyAmount;
			production_volume: EnergyVolume;
			production_measured_volume: EnergyVolume;
			production_costs: MoneyAmount;
			production_costs_tax_excluded: MoneyAmount;
			production_measured_costs_tax_excluded: MoneyAmount;
			aggregate: {
				electricity_usage_costs: MoneyAmount;
				electricity_usage_costs_tax_excluded: MoneyAmount;
				average_delivery_costs_per_kwh: MoneyAmount;
				average_delivery_costs_tax_excluded_per_kwh: MoneyAmount;
				average_production_costs_per_kwh: MoneyAmount;
				average_production_costs_tax_excluded_per_kwh: MoneyAmount;
				net_volume: EnergyVolume;
			};
		};
		gas_costs: {
			gas_delivery_costs: MoneyAmount;
			gas_delivery_costs_tax_excluded: MoneyAmount;
			gas_delivery_volume: GasVolume;
			aggregate: {
				gas_usage_costs: MoneyAmount;
				average_gas_usage_costs_per_m3: MoneyAmount;
			};
		};
		aggregate: {
			energy_supply_usage_costs: MoneyAmount;
			energy_supply_usage_costs_electricity_tax_excluded: MoneyAmount;
		};
	};
	asset_costs: {
		home_battery: AssetCosts;
		pv_system: AssetCosts;
		charge_point: AssetCosts;
		aggregate: FlexCosts;
	};
	total_costs: {
		energy_usage_costs: MoneyAmount;
		flextricity_costs: MoneyAmount;
		average_flextricity_costs_per_kwh: MoneyAmount;
		total_energy_costs: MoneyAmount;
	};
}

export default class Organization extends Authenticatable {
	constructor(
		homey: Homey,
		private readonly organizationUuid: string,
		private readonly addressId: string,
	) {
		super(homey);
	}

	public async getEnergysupplyCosts(
		start_date: DateString,
		end_date: DateString,
	): Promise<EnergysupplyCostsResponse> {
		const client = await this.getClient();

		const response = await client.get<Response<EnergysupplyCostsResponse>>(
			`/api/organizations/${this.organizationUuid}/addresses/${this.addressId}/energy-supply/costs`,
			{ params: { start_date, end_date } },
		);

		return response.data.data;
	}
}
