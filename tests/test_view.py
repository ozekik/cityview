from cityview.view import MapView, VirtualView


class DummyLayer:
    def __init__(self, payload):
        self.payload = payload

    def serialize(self):
        return self.payload


def test_map_view_configures_defaults_and_mode():
    view = MapView()

    assert view.mode == "map"
    assert view.theme == "dark"
    # map_style falls back to the selected theme when not provided
    assert view.map_style == "dark"
    assert view.map_provider == "carto"


def test_map_view_update_synchronizes_layers():
    view = MapView()
    layer_payload = {"id": "layer-1"}
    view.layers = [DummyLayer(layer_payload)]

    view.update()

    assert view._layers == [layer_payload]


def test_virtual_view_update_synchronizes_layers_and_defaults():
    view = VirtualView()
    layer_payload = {"id": "virtual-layer"}
    view.layers = [DummyLayer(layer_payload)]

    view.update()

    assert view.mode == "virtual"
    assert view.theme == "light"
    assert view._layers == [layer_payload]


def test_initial_layers_and_updates_are_isolated():
    from cityview import CityJSONLayer

    layer = CityJSONLayer("buildings", data="first")
    for view_type in (MapView, VirtualView):
        view = view_type(layers=[layer], width=700, height="50vh")
        snapshot = view.get_state()["_layers"]
        assert snapshot == [layer.serialize()]
        assert view.width == 700 and view.height == "50vh"
        layer.data = "second"
        view.update()
        assert snapshot[0]["data"] == "first"
        assert view.get_state()["_layers"][0]["data"] == "second"
        view.layers.clear()
        view.update()
        assert view._layers == []
        assert view_type().layers == []
        layer.data = "first"


def test_legacy_map_options_warn_without_sending_keys():
    import pytest

    with pytest.warns(DeprecationWarning, match="map_style"):
        view = MapView(map_provider="custom", api_keys={"key": "test"})
    assert "api_keys" not in view.get_state()


def test_mutating_nested_data_triggers_sync():
    from cityview import CityJSONLayer

    data = {"vertices": [[35, 139, 0]], "CityObjects": {}}
    view = VirtualView(layers=[CityJSONLayer(data=data)])
    changes = []
    view.observe(changes.append, names="_layers")
    data["vertices"][0][2] = 10
    view.update()
    assert len(changes) == 1
    assert changes[0]["old"][0]["data"]["vertices"][0][2] == 0
    assert changes[0]["new"][0]["data"]["vertices"][0][2] == 10


def test_selection_and_clicks_are_independent():
    from cityview import CityJSONLayer

    view = MapView(layers=[CityJSONLayer("a"), CityJSONLayer("b")])
    view.select("house", layer="a")
    view.select("house", layer="a")
    view.select("house", layer="b")
    assert len(view.selected_objects) == 2
    events = []
    view.on_click(events.append)
    click = {"event": "click", "object": {"id": "house", "layerId": "a"}}
    view._handle_event(view, click, [])
    view._handle_event(view, click, [])
    view.on_click(events.append, remove=True)
    view._handle_event(view, click, [])
    assert events == [click["object"]] * 2
    view.clear_selection()
    assert view.selected_objects == []
