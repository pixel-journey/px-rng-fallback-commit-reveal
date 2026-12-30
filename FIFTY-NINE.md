# 59 seconds is refused. The second byte does not choose the side.

The shortest timeout this lab accepts is `60` seconds. The longest is `604800`, which is `86400 * 7`.

| Timeout | Result |
| --- | --- |
| `59` | refused |
| `60` | accepted |
| `604800` | accepted |
| `604801` | refused |

The coin reads the first byte only. An even byte pays the player. An odd byte pays the house. A secret that starts `00` and then thirty-one `ff` bytes is still the player. A secret that starts `01` and then thirty-one `00` bytes is still the house.

This file does not call `orng.wax`.
