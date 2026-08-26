package com.erciyes.depotakipbackend.dto.rapor;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DashboardOzetResponse {
    private long toplamCihazSayisi;
    private long zimmetliCihazSayisi;
    private long depodakiCihazSayisi;
    private long bakimdakiCihazSayisi;
    private long hurdaCihazSayisi;
    private long toplamServisSayisi;
    private long sarfMalzemeKritikStokSayisi;
}
