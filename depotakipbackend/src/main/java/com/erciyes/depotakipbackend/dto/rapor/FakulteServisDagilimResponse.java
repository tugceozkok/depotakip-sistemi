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
public class FakulteServisDagilimResponse {
    private Long fakulteId;
    private String fakulteAdi;
    private long servisSayisi;
    private List<IslemDagilimItem> islemDagilimi;
}
