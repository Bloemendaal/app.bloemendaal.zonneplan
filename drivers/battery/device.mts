import type { HomeBatteryContract } from "../../src/home-battery.mjs";
import HomeBattery from "../../src/home-battery.mjs";
import ZonneplanDevice from "../zonneplan-device.mjs";

export default class BatteryDevice extends ZonneplanDevice<HomeBatteryContract> {
	public getHomeBattery(): HomeBattery {
		const { connectionUuid, contractUuid } = this.getData();

		return new HomeBattery(this.homey, connectionUuid, contractUuid);
	}

	public async refresh(): Promise<void> {
		const homeBattery = this.getHomeBattery();

		const data = await homeBattery.getHomeBattery();

		const [contract] = data.contracts;

		if (!contract) {
			await this.setUnavailable(
				this.__("devices.battery.errors.not_found"),
			).catch(this.error);

			return;
		}

		const { meta } = contract;

		await this.setAvailable().catch(this.error);
		await this.setMeterPower(homeBattery, meta).catch(this.error);
		await this.setMeterEarned(homeBattery).catch(this.error);
		await this.setCapabilityValue("measure_power", meta.power_ac);
		await this.setCapabilityValue("measure_battery", meta.state_of_charge / 10);
		await this.setCapabilityValue("meter_cycles", meta.cycle_count);
	}

	/**
	 * The home battery API provides cumulative data directly via the charts endpoint,
	 * so we can simply fetch the total charged and discharged energy from the latest
	 * cumulative measurement.
	 */
	private async setMeterPower(
		homeBattery: HomeBattery,
		meta: HomeBatteryContract["meta"],
	): Promise<void> {
		if (!meta.first_measured_at) {
			return;
		}

		const firstMeasuredInYear = new Date(meta.first_measured_at).getFullYear();

		// Get the cumulative data for the entire period from the first measurement
		const [cumulativeChart] = await homeBattery.getDailyCumulativeCharts(
			`${firstMeasuredInYear}-01-01`,
		);

		if (cumulativeChart.meta) {
			// Convert Wh to kWh
			const charged = cumulativeChart.meta.delivery / 1000;
			const discharged = cumulativeChart.meta.production / 1000;

			await this.setCapabilityValue("meter_power.charged", charged);
			await this.setCapabilityValue("meter_power.discharged", discharged);
		}
	}

	/**
	 * The API reports costs, so the amount is negated to get the earnings.
	 */
	private async setMeterEarned(homeBattery: HomeBattery): Promise<void> {
		const { chart } = await homeBattery.getAssetCostsCumulative();
		const { amount } = chart.series.costs.aggregate.sum_asset_costs;

		await this.setCapabilityValue("meter_earned", -amount / 10000000);
	}
}
