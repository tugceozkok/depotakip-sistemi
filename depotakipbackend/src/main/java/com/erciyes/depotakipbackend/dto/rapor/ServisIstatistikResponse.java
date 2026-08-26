package com.erciyes.depotakipbackend.dto.rapor;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ServisIstatistikResponse {
    private long toplamServisSayisi;
    private long toplamYapilanIslemSayisi;
    private List<IslemDagilimItem> islemDagilimi;
}
