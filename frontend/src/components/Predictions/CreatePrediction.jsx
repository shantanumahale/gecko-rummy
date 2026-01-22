import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../../store/useStore';

const CreatePrediction = () => {
  const navigate = useNavigate();
  const { createPrediction, loading } = useStore();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'general',
    endTime: '',
    options: ['', '']
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
  };

  const addOption = () => {
    setFormData({
      ...formData,
      options: [...formData.options, '']
    });
  };

  const removeOption = (index) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index);
      setFormData({ ...formData, options: newOptions });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate
    if (!formData.title || !formData.endTime) {
      alert('Please fill in all required fields');
      return;
    }

    const validOptions = formData.options.filter(opt => opt.trim() !== '');
    if (validOptions.length < 2) {
      alert('Please provide at least 2 options');
      return;
    }

    const endTime = new Date(formData.endTime);
    if (endTime <= new Date()) {
      alert('End time must be in the future');
      return;
    }

    const result = await createPrediction({
      title: formData.title,
      description: formData.description,
      category: formData.category,
      endTime: endTime.toISOString(),
      options: validOptions
    });

    if (result.success) {
      alert('Prediction created successfully!');
      navigate('/');
    } else {
      alert(result.message || 'Failed to create prediction');
    }
  };

  return (
    <div className="create-prediction">
      <button className="btn-back" onClick={() => navigate('/')}>
        ← Back
      </button>

      <div className="create-prediction-card">
        <h1>Create New Prediction</h1>
        <p className="subtitle">Create a prediction market for anything!</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Will it rain tomorrow?"
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Provide more details about this prediction..."
              rows="4"
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
            >
              <option value="general">General</option>
              <option value="sports">Sports</option>
              <option value="politics">Politics</option>
              <option value="entertainment">Entertainment</option>
              <option value="technology">Technology</option>
              <option value="crypto">Crypto</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>End Time *</label>
            <input
              type="datetime-local"
              name="endTime"
              value={formData.endTime}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Options * (minimum 2)</label>
            {formData.options.map((option, index) => (
              <div key={index} className="option-input-group">
                <input
                  type="text"
                  value={option}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                />
                {formData.options.length > 2 && (
                  <button
                    type="button"
                    className="btn-remove"
                    onClick={() => removeOption(index)}
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="btn-secondary"
              onClick={addOption}
            >
              + Add Option
            </button>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating...' : 'Create Prediction'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreatePrediction;
