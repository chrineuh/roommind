# Repository Coverage

[Full report](https://htmlpreview.github.io/?https://github.com/chrineuh/roommind/blob/python-coverage-comment-action-data/htmlcov/index.html)

| Name                                                               |    Stmts |     Miss |   Cover |   Missing |
|------------------------------------------------------------------- | -------: | -------: | ------: | --------: |
| custom\_components/roommind/\_\_init\_\_.py                        |      152 |       83 |     45% |41-43, 49-76, 99-100, 106-144, 149-162, 178-201, 232, 236-240, 246-247, 266-267 |
| custom\_components/roommind/binary\_sensor.py                      |       80 |        0 |    100% |           |
| custom\_components/roommind/climate.py                             |      489 |        1 |     99% |       733 |
| custom\_components/roommind/config\_flow.py                        |       11 |       11 |      0% |      3-23 |
| custom\_components/roommind/const.py                               |      277 |        0 |    100% |           |
| custom\_components/roommind/control/\_\_init\_\_.py                |        0 |        0 |    100% |           |
| custom\_components/roommind/control/analytics\_simulator.py        |      251 |        2 |     99% |   92, 125 |
| custom\_components/roommind/control/direct\_valve.py               |      142 |        0 |    100% |           |
| custom\_components/roommind/control/mpc\_controller.py             |     1698 |       53 |     97% |306, 352-353, 437-438, 444-445, 457-467, 911-913, 1007-1014, 1051-1053, 1095-1096, 1119, 1345, 2245, 2485, 2488, 2600-2602, 2627-2629, 2631-2641, 2670, 2784, 2869-2871, 2965-2967, 2992-2994, 3642, 3644, 3655, 3657, 3662, 3667, 3689, 3691 |
| custom\_components/roommind/control/mpc\_optimizer.py              |      503 |        2 |     99% |  758, 869 |
| custom\_components/roommind/control/residual\_heat.py              |       48 |        0 |    100% |           |
| custom\_components/roommind/control/solar.py                       |       83 |        1 |     99% |        75 |
| custom\_components/roommind/control/thermal\_model.py              |      574 |        2 |     99% | 531, 1345 |
| custom\_components/roommind/coordinator.py                         |     2192 |       69 |     97% |323-324, 725-726, 761-762, 765-766, 770-771, 1813-1814, 1824, 1826, 2496, 2564, 2593-2594, 2645, 2830, 2834, 2898, 2900, 2903-2912, 2980, 3210-3213, 3819, 3828, 3850, 3858, 3864, 3904, 3908, 3910, 3913, 3918, 3971, 3984, 4032-4033, 4045, 4090, 4266, 4271-4276, 4280, 4308, 4537, 4573-4574, 4668-4669, 4688, 4739-4740, 4759-4764, 4781-4782 |
| custom\_components/roommind/deprecation.py                         |       56 |        0 |    100% |           |
| custom\_components/roommind/diagnostics.py                         |      253 |        0 |    100% |           |
| custom\_components/roommind/managers/\_\_init\_\_.py               |        0 |        0 |    100% |           |
| custom\_components/roommind/managers/ac\_coil\_dry\_manager.py     |      253 |        0 |    100% |           |
| custom\_components/roommind/managers/ac\_dry\_manager.py           |      206 |        0 |    100% |           |
| custom\_components/roommind/managers/air\_quality\_manager.py      |      148 |        0 |    100% |           |
| custom\_components/roommind/managers/arrival\_predictor.py         |      157 |        0 |    100% |           |
| custom\_components/roommind/managers/boiler\_release.py            |      188 |        0 |    100% |           |
| custom\_components/roommind/managers/compressor\_group\_manager.py |      342 |        3 |     99% |213, 376, 466 |
| custom\_components/roommind/managers/cover\_manager.py             |      227 |        0 |    100% |           |
| custom\_components/roommind/managers/cover\_orchestrator.py        |      302 |        1 |     99% |       218 |
| custom\_components/roommind/managers/device\_setpoint\_tracker.py  |      154 |        0 |    100% |           |
| custom\_components/roommind/managers/ekf\_training\_manager.py     |       71 |        0 |    100% |           |
| custom\_components/roommind/managers/flow\_analyzer.py             |       85 |        3 |     96% |129, 147-148 |
| custom\_components/roommind/managers/head\_offset\_tracker.py      |       67 |        2 |     97% |    97, 99 |
| custom\_components/roommind/managers/heat\_source\_orchestrator.py |      126 |        2 |     98% |   69, 202 |
| custom\_components/roommind/managers/humidity\_manager.py          |       97 |        0 |    100% |           |
| custom\_components/roommind/managers/mold\_manager.py              |      115 |        0 |    100% |           |
| custom\_components/roommind/managers/price\_manager.py             |       87 |        0 |    100% |           |
| custom\_components/roommind/managers/recent\_temps.py              |       66 |        0 |    100% |           |
| custom\_components/roommind/managers/residual\_heat\_tracker.py    |      202 |        4 |     98% |150, 153, 222-223 |
| custom\_components/roommind/managers/room\_fan\_manager.py         |       56 |        0 |    100% |           |
| custom\_components/roommind/managers/setback\_limit\_tracker.py    |      144 |        1 |     99% |       216 |
| custom\_components/roommind/managers/solar\_sensor\_manager.py     |      285 |        1 |     99% |       347 |
| custom\_components/roommind/managers/valve\_manager.py             |      110 |        0 |    100% |           |
| custom\_components/roommind/managers/weather\_manager.py           |       59 |        0 |    100% |           |
| custom\_components/roommind/managers/window\_manager.py            |       93 |        0 |    100% |           |
| custom\_components/roommind/repairs.py                             |       15 |        0 |    100% |           |
| custom\_components/roommind/sensor.py                              |       79 |        1 |     99% |       130 |
| custom\_components/roommind/services/\_\_init\_\_.py               |        0 |        0 |    100% |           |
| custom\_components/roommind/services/analytics\_service.py         |      232 |        0 |    100% |           |
| custom\_components/roommind/services/analytics\_stats.py           |      205 |        4 |     98% |80, 109, 117, 159 |
| custom\_components/roommind/services/heating\_analysis.py          |       39 |        0 |    100% |           |
| custom\_components/roommind/services/model\_backtest.py            |       77 |        0 |    100% |           |
| custom\_components/roommind/store.py                               |      186 |        0 |    100% |           |
| custom\_components/roommind/switch.py                              |      114 |        0 |    100% |           |
| custom\_components/roommind/utils/\_\_init\_\_.py                  |        0 |        0 |    100% |           |
| custom\_components/roommind/utils/area\_utils.py                   |       36 |        0 |    100% |           |
| custom\_components/roommind/utils/device\_utils.py                 |      211 |        0 |    100% |           |
| custom\_components/roommind/utils/history\_store.py                |      186 |        2 |     99% |     98-99 |
| custom\_components/roommind/utils/mold\_utils.py                   |       34 |        0 |    100% |           |
| custom\_components/roommind/utils/notification\_utils.py           |      126 |        0 |    100% |           |
| custom\_components/roommind/utils/presence\_utils.py               |       75 |        0 |    100% |           |
| custom\_components/roommind/utils/price\_utils.py                  |      201 |        2 |     99% |   90, 176 |
| custom\_components/roommind/utils/schedule\_utils.py               |      347 |        3 |     99% |   533-535 |
| custom\_components/roommind/utils/sensor\_utils.py                 |       29 |        1 |     97% |        25 |
| custom\_components/roommind/utils/temp\_utils.py                   |       26 |        0 |    100% |           |
| custom\_components/roommind/websocket\_api.py                      |      457 |       13 |     97% |868, 1043, 1063-1065, 1084-1087, 1234-1239, 1298-1303 |
| **TOTAL**                                                          | **13124** |  **267** | **98%** |           |


## Setup coverage badge

Below are examples of the badges you can use in your main branch `README` file.

### Direct image

[![Coverage badge](https://raw.githubusercontent.com/chrineuh/roommind/python-coverage-comment-action-data/badge.svg)](https://htmlpreview.github.io/?https://github.com/chrineuh/roommind/blob/python-coverage-comment-action-data/htmlcov/index.html)

This is the one to use if your repository is private or if you don't want to customize anything.

### [Shields.io](https://shields.io) Json Endpoint

[![Coverage badge](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/chrineuh/roommind/python-coverage-comment-action-data/endpoint.json)](https://htmlpreview.github.io/?https://github.com/chrineuh/roommind/blob/python-coverage-comment-action-data/htmlcov/index.html)

Using this one will allow you to [customize](https://shields.io/endpoint) the look of your badge.
It won't work with private repositories. It won't be refreshed more than once per five minutes.

### [Shields.io](https://shields.io) Dynamic Badge

[![Coverage badge](https://img.shields.io/badge/dynamic/json?color=brightgreen&label=coverage&query=%24.message&url=https%3A%2F%2Fraw.githubusercontent.com%2Fchrineuh%2Froommind%2Fpython-coverage-comment-action-data%2Fendpoint.json)](https://htmlpreview.github.io/?https://github.com/chrineuh/roommind/blob/python-coverage-comment-action-data/htmlcov/index.html)

This one will always be the same color. It won't work for private repos. I'm not even sure why we included it.

## What is that?

This branch is part of the
[python-coverage-comment-action](https://github.com/marketplace/actions/python-coverage-comment)
GitHub Action. All the files in this branch are automatically generated and may be
overwritten at any moment.