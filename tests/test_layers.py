import json
from pathlib import Path

import pytest

from cityview.layers.cityjson import CityJSONLayer


def test_cityjson_layer_serialize_preserves_core_fields():
    payload = json.dumps({"CityObjects": {}})
    layer = CityJSONLayer(
        id="demo-layer",
        data=payload,
        get_fill_color="item => item.color",
    )

    serialized = layer.serialize()

    assert serialized == {
        "type": "CityJSONLayer",
        "id": "demo-layer",
        "format": "cityjson",
        "data": payload,
        "visible": True,
        "opacity": 1.0,
        "getFillColor": "item => item.color",
    }


def test_cityjson_layer_can_overwrite_format():
    layer = CityJSONLayer(id=None, data=None, format="cityjsonseq")

    assert layer.serialize()["format"] == "cityjsonseq"


def test_shared_layer_payload():
    expected = json.loads(Path(__file__).with_name("layer.json").read_text())
    layer = CityJSONLayer(
        "terrain", data={"vertices": [], "CityObjects": {}}, get_fill_color="#336699"
    )
    assert layer.serialize() == expected
    with pytest.raises(TypeError):
        CityJSONLayer(data={}, format="cityjsonseq").serialize()


def test_color_scales_serialize_on_style_updates():
    import cityview as cv

    layer = CityJSONLayer(fill_color=cv.CategoricalColor("usage", {"住宅": "red"}))
    view = cv.VirtualView(layers=[layer])
    assert view._style_0["getFillColor"]["colors"] == {"住宅": "red"}
    layer.fill_color = cv.ContinuousColor("height", (0, 10))
    assert view._style_0["getFillColor"]["domain"] == [0, 10]
    with pytest.raises(ValueError):
        cv.ContinuousColor("height", (1, 1))


def test_remote_source():
    layer = CityJSONLayer(url="/tiles/a.city.jsonl", format="cityjsonseq")
    assert layer.source()["url"] == "/tiles/a.city.jsonl"
    with pytest.raises(ValueError):
        CityJSONLayer(url="/tile", data="inline").source()


def test_tile_policy_serializes_in_distance_order():
    layer = CityJSONLayer(
        url="/tile.city.jsonl",
        bounds=(138, 34, 140, 36),
        lod_by_distance={2000: 1, 500: 2.1},
    )
    assert layer.style()["lodByDistance"] == [(500, 2.1), (2000, 1)]
    with pytest.raises(ValueError):
        CityJSONLayer(bounds=(140, 36, 138, 34))
    with pytest.raises(ValueError):
        CityJSONLayer(lod_by_distance={-1: 2})
