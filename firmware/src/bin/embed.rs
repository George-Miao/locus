#![no_main]
#![no_std]

use defmt_rtt as _;
use panic_probe as _;

#[embassy_executor::main]
async fn main(spawner: embassy_executor::Spawner) {
    locus::firmware::run(spawner).await
}
